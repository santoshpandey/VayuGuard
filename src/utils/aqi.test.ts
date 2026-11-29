import { describe, expect, it } from 'vitest';
import { aqiAccent, riskStyles, slotEmoji, tierFromAqi } from './aqi';

describe('tierFromAqi', () => {
  it.each([
    [0, 'good', 'Good'],
    [50, 'good', 'Good'],
    [51, 'moderate', 'Moderate'],
    [100, 'moderate', 'Moderate'],
    [101, 'poor', 'Poor'],
    [200, 'poor', 'Poor'],
    [201, 'very-poor', 'Very Poor'],
    [300, 'very-poor', 'Very Poor'],
    [301, 'severe', 'Severe'],
  ] as const)('maps AQI %i to %s', (aqi, tier, label) => {
    expect(tierFromAqi(aqi)).toEqual({ tier, label });
  });
});

describe('aqiAccent', () => {
  it.each(['good', 'moderate', 'poor', 'very-poor', 'severe'] as const)(
    'returns complete styles for the %s tier',
    (tier) => {
      const accent = aqiAccent(tier);
      expect(accent.text).toMatch(/^text-/);
      expect(accent.bg).toMatch(/^bg-/);
      expect(accent.border).toMatch(/^border-/);
      expect(typeof accent.glow).toBe('boolean');
    }
  );
});

describe('riskStyles', () => {
  it.each([
    ['safe', 'SAFE WINDOW'],
    ['moderate', 'CAUTION'],
    ['hazardous', 'SMOG TRAP'],
  ] as const)('labels %s as %s', (risk, label) => {
    expect(riskStyles(risk).label).toBe(label);
  });
});

describe('slotEmoji', () => {
  it.each([
    ['Morning routine', '🌅'],
    ['at dawn', '🌅'],
    ['Midday plan', '☀️'],
    ['afternoon', '☀️'],
    ['noon break', '☀️'],
    ['Evening commute', '🌆'],
    ['Night routine', '🌙'],
    ['Anytime', '🕐'],
  ])('uses the right icon for %s', (slot, emoji) => {
    expect(slotEmoji(slot)).toBe(emoji);
  });
});
