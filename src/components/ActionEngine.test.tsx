import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ActionEngine } from './ActionEngine';
import type { DailyRoutine, IndoorHack, SustainableAlternative } from '../types';

const routine: DailyRoutine = {
  id: 'routine-1',
  timeSlot: 'Morning',
  title: 'Choose an indoor workout',
  action: 'Avoid outdoor exercise during the morning smog peak.',
  riskLevel: 'hazardous',
  directImpactMetric: 'Lower exposure',
  impactExplanation: 'Less time outdoors reduces inhaled pollution.',
  exposureReductionPct: 12,
  co2SavedKg: 0,
};

const hacks: IndoorHack[] = [
  {
    id: 'hack-zero',
    title: 'Wet mop',
    category: 'zero-cost',
    difficulty: 'easy',
    steps: ['Use a damp mop'],
    pm25ReductionPercent: 20,
    scientificWhy: 'Wet cleaning prevents dust resuspension.',
    exposureReductionPct: 8,
    co2SavedKg: 0,
  },
  {
    id: 'hack-equipment',
    title: 'Run a HEPA purifier',
    category: 'equipment',
    difficulty: 'moderate',
    steps: ['Run it in the bedroom'],
    pm25ReductionPercent: 50,
    scientificWhy: 'HEPA filters capture fine particles.',
    exposureReductionPct: 15,
    co2SavedKg: 0,
  },
];

const alternatives: SustainableAlternative[] = [];

describe('ActionEngine', () => {
  it('marks a routine completed and reports its impact values', () => {
    const onToggleComplete = vi.fn();
    render(
      <ActionEngine
        tab="routine"
        onTabChange={vi.fn()}
        routines={[routine]}
        hacks={hacks}
        alternatives={alternatives}
        completedIds={new Set()}
        onToggleComplete={onToggleComplete}
        loading={false}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Mark Completed' }));
    expect(onToggleComplete).toHaveBeenCalledWith('routine-1', 12, 0);
  });

  it('filters indoor suggestions by cost category', () => {
    const onTabChange = vi.fn();
    render(
      <ActionEngine
        tab="routine"
        onTabChange={onTabChange}
        routines={[routine]}
        hacks={hacks}
        alternatives={alternatives}
        completedIds={new Set()}
        onToggleComplete={vi.fn()}
        loading={false}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Indoor Air' }));
    expect(onTabChange).toHaveBeenCalledWith('indoor');
  });

  it('shows only zero-cost hacks after selecting that filter', () => {
    render(
      <ActionEngine
        tab="indoor"
        onTabChange={vi.fn()}
        routines={[routine]}
        hacks={hacks}
        alternatives={alternatives}
        completedIds={new Set()}
        onToggleComplete={vi.fn()}
        loading={false}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Zero-Cost' }));
    expect(screen.getByRole('heading', { name: 'Wet mop' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Run a HEPA purifier' })).not.toBeInTheDocument();
  });
});
