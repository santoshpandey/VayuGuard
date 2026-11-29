import { describe, expect, it } from 'vitest';
import { createInitialImpactState, impactReducer } from './impact';

describe('impactReducer', () => {
  it('starts with no completed actions or impact', () => {
    expect(createInitialImpactState()).toEqual({
      completedIds: new Set(),
      exposureReducedPct: 0,
      emissionsSavedKg: 0,
      credits: new Map(),
    });
  });

  it('adds and removes action credits using the values captured at completion', () => {
    const first = impactReducer(createInitialImpactState(), {
      type: 'toggle',
      id: 'walk',
      exposurePct: 12,
      co2Kg: 1.26,
    });
    const second = impactReducer(first, {
      type: 'toggle',
      id: 'metro',
      exposurePct: 18,
      co2Kg: 0.84,
    });
    const removed = impactReducer(second, {
      type: 'toggle',
      id: 'walk',
      exposurePct: 99,
      co2Kg: 99,
    });

    expect(second.completedIds).toEqual(new Set(['walk', 'metro']));
    expect(second.exposureReducedPct).toBe(30);
    expect(second.emissionsSavedKg).toBe(2.1);
    expect(removed.completedIds).toEqual(new Set(['metro']));
    expect(removed.exposureReducedPct).toBe(18);
    expect(removed.emissionsSavedKg).toBe(0.8);
  });

  it('caps individual and total exposure credits without corrupting later removals', () => {
    let state = createInitialImpactState();
    for (let index = 0; index < 5; index += 1) {
      state = impactReducer(state, {
        type: 'toggle',
        id: `action-${index}`,
        exposurePct: 40,
        co2Kg: 0,
      });
    }

    expect(state.exposureReducedPct).toBe(92);
    state = impactReducer(state, {
      type: 'toggle',
      id: 'action-0',
      exposurePct: 40,
      co2Kg: 0,
    });
    expect(state.exposureReducedPct).toBe(92);
    expect(state.completedIds.size).toBe(4);
  });

  it('ignores non-finite and negative impact values', () => {
    const state = impactReducer(createInitialImpactState(), {
      type: 'toggle',
      id: 'invalid',
      exposurePct: Number.NaN,
      co2Kg: Number.POSITIVE_INFINITY,
    });

    expect(state.exposureReducedPct).toBe(0);
    expect(state.emissionsSavedKg).toBe(0);
    const negative = impactReducer(state, {
      type: 'toggle',
      id: 'negative',
      exposurePct: -10,
      co2Kg: -1,
    });
    expect(negative.exposureReducedPct).toBe(0);
    expect(negative.emissionsSavedKg).toBe(0);
  });

  it('resets all impact state', () => {
    const state = impactReducer(
      impactReducer(createInitialImpactState(), {
        type: 'toggle',
        id: 'walk',
        exposurePct: 10,
        co2Kg: 2,
      }),
      { type: 'reset' }
    );

    expect(state).toEqual(createInitialImpactState());
  });
});
