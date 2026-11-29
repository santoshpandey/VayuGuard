import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CITY_PRESETS } from '../data/presets';
import {
  fetchAirQuality,
  getSafeVentilationWindow,
  searchLocations,
} from './airQualityApi';
import type { HourlyAirQuality } from '../types';

function forecast(hours: Array<[string, number]>): HourlyAirQuality[] {
  return hours.map(([time, pm25]) => ({ time, pm25, aqi: Math.round(pm25 * 2) }));
}

function mockResponse(body: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe('getSafeVentilationWindow', () => {
  it('chooses the lowest-particle consecutive midday two-hour period', () => {
    const hours = forecast([
      ['2026-03-01T11:00', 20],
      ['2026-03-01T12:00', 30],
      ['2026-03-01T13:00', 8],
      ['2026-03-01T14:00', 10],
      ['2026-03-01T15:00', 20],
      ['2026-03-01T16:00', 4],
    ]);

    expect(getSafeVentilationWindow(hours)).toBe('1:00 PM – 2:00 PM');
  });

  it('returns a clear message when no eligible consecutive forecast pair exists', () => {
    expect(getSafeVentilationWindow([])).toBe('No 2-hour forecast window available');
    expect(
      getSafeVentilationWindow(
        forecast([
          ['2026-03-01T09:00', 4],
          ['2026-03-01T10:00', 3],
          ['2026-03-01T17:00', 2],
        ])
      )
    ).toBe('No 2-hour forecast window available');
  });

  it('does not combine non-consecutive or out-of-range hours', () => {
    const hours = forecast([
      ['2026-03-01T11:00', 1],
      ['2026-03-01T13:00', 1],
      ['2026-03-01T14:00', 2],
      ['2026-03-01T16:00', 1],
      ['2026-03-01T17:00', 1],
    ]);

    expect(getSafeVentilationWindow(hours)).toBe('1:00 PM – 2:00 PM');
  });

  it('formats the last eligible afternoon slot', () => {
    expect(
      getSafeVentilationWindow(
        forecast([
          ['2026-03-01T15:00', 1],
          ['2026-03-01T16:00', 1],
        ])
      )
    ).toBe('3:00 PM – 4:00 PM');
  });

  it('formats noon and the morning-to-noon boundary correctly', () => {
    expect(
      getSafeVentilationWindow(
        forecast([
          ['2026-03-01T11:00', 1],
          ['2026-03-01T12:00', 1],
        ])
      )
    ).toBe('11:00 AM – 12:00 PM');
    expect(
      getSafeVentilationWindow(
        forecast([
          ['2026-03-01T12:00', 1],
          ['2026-03-01T13:00', 1],
        ])
      )
    ).toBe('12:00 PM – 1:00 PM');
  });

  it('skips missing forecast points safely', () => {
    expect(getSafeVentilationWindow(new Array<HourlyAirQuality>(2))).toBe(
      'No 2-hour forecast window available'
    );
  });
});

describe('fetchAirQuality', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  it('maps current and hourly data into a city forecast', async () => {
    vi.mocked(fetch).mockResolvedValue(
      mockResponse({
        current: { us_aqi: 101.4, pm2_5: 12.34 },
        hourly: {
          time: ['2026-03-01T13:00', '2026-03-01T14:00'],
          pm2_5: [12.4, 9.2],
          us_aqi: [52, 38],
        },
      })
    );

    const result = await fetchAirQuality(CITY_PRESETS[0]!);

    expect(result.city).toMatchObject({
      id: 'noida',
      aqi: 101,
      pm25: 12.3,
      tier: 'poor',
      tierLabel: 'Poor',
    });
    expect(result.hourly).toEqual([
      { time: '2026-03-01T13:00', pm25: 12.4, aqi: 52 },
      { time: '2026-03-01T14:00', pm25: 9.2, aqi: 38 },
    ]);
    expect(result.safeVentilationWindow).toBe('1:00 PM – 2:00 PM');
    expect(fetch).toHaveBeenCalledOnce();
    const requestedUrl = new URL(vi.mocked(fetch).mock.calls[0]![0] as string);
    expect(requestedUrl.searchParams.get('timezone')).toBe('auto');
  });

  it('rejects unsuccessful responses and missing current readings', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(mockResponse({}, false, 503));
    await expect(fetchAirQuality(CITY_PRESETS[0]!)).rejects.toThrow(
      'Air quality request failed (503)'
    );

    vi.mocked(fetch).mockResolvedValueOnce(mockResponse({ current: { us_aqi: Infinity } }));
    await expect(fetchAirQuality(CITY_PRESETS[0]!)).rejects.toThrow(
      'Air quality response did not include current AQI and PM2.5'
    );
  });

  it('rejects missing hourly data and filters invalid hourly readings', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      mockResponse({ current: { us_aqi: 42, pm2_5: 5 }, hourly: {} })
    );
    await expect(fetchAirQuality(CITY_PRESETS[0]!)).rejects.toThrow(
      'Air quality response did not include hourly data'
    );

    vi.mocked(fetch).mockResolvedValueOnce(
      mockResponse({
        current: { us_aqi: 42, pm2_5: 5 },
        hourly: {
          time: ['2026-03-01T12:00', '2026-03-01T13:00'],
          pm2_5: [null, 8],
          us_aqi: [20, 16],
        },
      })
    );
    const result = await fetchAirQuality(CITY_PRESETS[0]!);
    expect(result.hourly).toEqual([{ time: '2026-03-01T13:00', pm25: 8, aqi: 16 }]);
  });
});

describe('searchLocations', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  it('returns geocoding results and encodes the query', async () => {
    vi.mocked(fetch).mockResolvedValue(
      mockResponse({ results: [{ id: 1, name: 'New Delhi', latitude: 28.6, longitude: 77.2 }] })
    );

    const results = await searchLocations('New Delhi');

    expect(results).toHaveLength(1);
    const requestedUrl = new URL(vi.mocked(fetch).mock.calls[0]![0] as string);
    expect(requestedUrl.searchParams.get('name')).toBe('New Delhi');
    expect(requestedUrl.searchParams.get('count')).toBe('5');
  });

  it('returns an empty list when no results are present and reports HTTP errors', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(mockResponse({}));
    await expect(searchLocations('Nowhere')).resolves.toEqual([]);

    vi.mocked(fetch).mockResolvedValueOnce(mockResponse({}, false, 429));
    await expect(searchLocations('Nowhere')).rejects.toThrow('Location search failed (429)');
  });
});
