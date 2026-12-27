import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PlanSelector } from './PlanSelector';
import { planFitsBase } from '../lib/planCatalog';
import { usePlanStore } from '../store/usePlanStore';
import type { PlanInfo } from '../types';

const sched1: PlanInfo = {
    id: 'frr_5k_01',
    name: 'Faster Road Racing: 5K Schedule 1',
    description: '"5K Schedule 1: 30 to 40 Miles per Week" from "Faster Road Racing" by Pete Pfitzinger. "This schedule is for runners who have been training 25 to 35 miles per week."',
    type: '5K',
    weeks: 13,
    path: 'plans/frr_5k_01.yaml',
    shortName: 'Schedule 1',
    startingMi: 30,
    peakMi: 40,
};

const sched3: PlanInfo = {
    ...sched1,
    id: 'frr_5k_03',
    name: 'Faster Road Racing: 5K Schedule 3',
    path: 'plans/frr_5k_03.yaml',
    shortName: 'Schedule 3',
    startingMi: 60,
    peakMi: 70,
};

describe('planFitsBase', () => {
    it('fits when the base is between startingMi and peakMi inclusive', () => {
        expect(planFitsBase(sched1, 30)).toBe(true);
        expect(planFitsBase(sched1, 35)).toBe(true);
        expect(planFitsBase(sched1, 40)).toBe(true);
    });

    it('does not fit below the starting mileage or above the peak', () => {
        expect(planFitsBase(sched1, 25)).toBe(false);
        expect(planFitsBase(sched1, 45)).toBe(false);
        expect(planFitsBase(sched3, 35)).toBe(false);
    });

    it('never fits without a base or without structured metadata', () => {
        expect(planFitsBase(sched1, null)).toBe(false);
        expect(planFitsBase({ ...sched1, startingMi: undefined, peakMi: undefined }, 35)).toBe(false);
    });
});

describe('PlanSelector', () => {
    beforeEach(() => {
        usePlanStore.setState({ availablePlans: [sched1, sched3], units: 'mi' });
    });

    it('renders the authored shortName and structured mileage metadata in miles', () => {
        render(<PlanSelector selectedId="frr_5k_01" onSelect={vi.fn()} />);
        expect(screen.getByText('Schedule 1')).toBeInTheDocument();
        expect(screen.getByText('13 weeks · starts 30 mi/wk · peaks 40 mi/wk')).toBeInTheDocument();
        expect(screen.getByText('13 weeks · starts 60 mi/wk · peaks 70 mi/wk')).toBeInTheDocument();
    });

    it('converts structured mileage metadata and base options to km when km is selected', () => {
        usePlanStore.setState({ units: 'km' });
        render(<PlanSelector selectedId="frr_5k_01" onSelect={vi.fn()} />);
        expect(screen.getByText('13 weeks · starts 48 km/wk · peaks 64 km/wk')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: '50–65 km/wk' })).toBeInTheDocument();
    });

    it('marks fitting plans once a current-mileage range is picked, and clears on re-click', () => {
        render(<PlanSelector selectedId="frr_5k_01" onSelect={vi.fn()} />);
        expect(screen.queryByText('✓ Fits your base')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: '30s mi/wk' }));
        expect(screen.getAllByText('✓ Fits your base')).toHaveLength(1);

        fireEvent.click(screen.getByRole('button', { name: '30s mi/wk' }));
        expect(screen.queryByText('✓ Fits your base')).not.toBeInTheDocument();
    });
});
