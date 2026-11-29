import { beforeEach, describe, expect, it } from 'vitest';
import { CITY_PRESETS, DEFAULT_HOUSEHOLD, getFallbackPlan } from '../data/presets';
import {
  API_KEY_STORAGE,
  askSmogCoach,
  loadApiKey,
  sanitizeUserPrompt,
  saveApiKey,
} from './gemini';

const city = CITY_PRESETS[0]!;
const plan = getFallbackPlan(city.id);

describe('sanitizeUserPrompt', () => {
  it('strips control characters, trims whitespace, and enforces the length limit', () => {
    expect(sanitizeUserPrompt('  safe\u0000 air\u001F  ')).toBe('safe air');
    expect(sanitizeUserPrompt('123456', 3)).toBe('123');
  });
});

describe('API key storage', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it('stores trimmed keys only in session storage and removes blank values', () => {
    saveApiKey('  test-key  ');
    expect(loadApiKey()).toBe('test-key');
    expect(window.sessionStorage.getItem(API_KEY_STORAGE)).toBe('test-key');

    saveApiKey('   ');
    expect(loadApiKey()).toBe('');
    expect(window.sessionStorage.getItem(API_KEY_STORAGE)).toBeNull();
  });
});

describe('offline Smog Coach', () => {
  it('recommends indoor activity for evening outdoor exercise on a severe AQI day', async () => {
    const reply = await askSmogCoach(
      '',
      { ...city, aqi: 320 },
      DEFAULT_HOUSEHOLD,
      [{ role: 'user', text: 'Can kids play football outside at 5 PM?' }],
      plan
    );

    expect(reply.verdict).toContain('Not Recommended');
    expect(reply.answer).toContain('skip outdoor practice today');
    expect(reply.answer).toContain(plan.safeVentilationWindow);
  });

  it('answers ventilation questions using the active forecast window', async () => {
    const reply = await askSmogCoach(
      '',
      { ...city, aqi: 150 },
      DEFAULT_HOUSEHOLD,
      [{ role: 'user', text: 'When should I open windows to ventilate?' }],
      plan
    );

    expect(reply.verdict).toContain('Use the Safe Window');
    expect(reply.answer).toContain(plan.safeVentilationWindow);
  });

  it('uses the general contextual answer for unrelated questions', async () => {
    const reply = await askSmogCoach(
      '',
      city,
      { family: [], homeSetup: [] },
      [{ role: 'user', text: 'How does air quality work?' }],
      plan
    );

    expect(reply.answer).toContain(plan.advisorySummary);
    expect(reply.answer).toContain('Ask me about a specific time or activity');
  });
});
