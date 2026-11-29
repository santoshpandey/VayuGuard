import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CITY_PRESETS } from './data/presets';
import { fetchAirQuality } from './services/airQualityApi';
import App from './App';

vi.mock('./services/airQualityApi', () => ({
  fetchAirQuality: vi.fn(),
  searchLocations: vi.fn(),
}));

vi.mock('./services/gemini', () => ({
  askSmogCoach: vi.fn(),
  auditImage: vi.fn(),
  generateCommunityAlert: vi.fn(),
  generatePlan: vi.fn(),
  loadApiKey: vi.fn(() => ''),
  saveApiKey: vi.fn(),
  sanitizeUserPrompt: vi.fn((value: string) => value.trim()),
}));

describe('App', () => {
  beforeEach(() => {
    vi.mocked(fetchAirQuality).mockResolvedValue({
      city: CITY_PRESETS[0]!,
      hourly: [],
      safeVentilationWindow: '1:30 PM – 3:30 PM',
    });
    HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  it('updates and reverses the visible impact when a routine is completed', async () => {
    render(<App />);

    expect(await screen.findByText('Live Open-Meteo AQI and forecast')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Mark Completed' })[0]!);

    await waitFor(() => expect(screen.getByText('−25%')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Completed Today' }));

    await waitFor(() => expect(screen.getByText('−0%')).toBeInTheDocument());
  });
});
