import type { ImpactState } from '../types';

export type ImpactAction =
  | { type: 'reset' }
  | { type: 'toggle'; id: string; exposurePct: number; co2Kg: number };

export function createInitialImpactState(): ImpactState {
  return {
    completedIds: new Set(),
    exposureReducedPct: 0,
    emissionsSavedKg: 0,
    credits: new Map(),
  };
}

export function impactReducer(state: ImpactState, action: ImpactAction): ImpactState {
  if (action.type === 'reset') return createInitialImpactState();

  const completedIds = new Set(state.completedIds);
  const credits = new Map(state.credits);
  if (completedIds.has(action.id)) {
    completedIds.delete(action.id);
    credits.delete(action.id);
  } else {
    completedIds.add(action.id);
    credits.set(action.id, {
      exposure: Math.min(25, Math.max(0, finiteOrZero(action.exposurePct))),
      co2: Math.max(0, finiteOrZero(action.co2Kg)),
    });
  }

  const totals = [...credits.values()].reduce(
    (sum, credit) => ({
      exposure: sum.exposure + credit.exposure,
      co2: sum.co2 + credit.co2,
    }),
    { exposure: 0, co2: 0 }
  );

  return {
    completedIds,
    exposureReducedPct: Math.min(92, Math.round(totals.exposure)),
    emissionsSavedKg: Math.round(totals.co2 * 10) / 10,
    credits,
  };
}

function finiteOrZero(value: number): number {
  return Number.isFinite(value) ? value : 0;
}
