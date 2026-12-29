import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { PlanViewer } from './PlanViewer';
import { usePlanStore } from '../store/usePlanStore';
import { fetchPlan } from '../lib/parser';
import type { Plan, PlanInfo } from '../types';

vi.mock('../lib/parser', () => ({
    fetchPlan: vi.fn(),
}));

const mockFetchPlan = vi.mocked(fetchPlan);

const plan: Plan = {
    id: 'test_plan',
    name: 'Test Plan',
    type: 'Marathon',
    units: 'mi',
    schedule: [{
        workouts: [
            { title: 'Run A' },
            { title: 'Run B' },
            { title: 'Run C' }
        ]
    }]
};

const planInfo: PlanInfo = {
    id: 'test_plan',
    name: 'Test Plan',
    description: 'Test Plan Description',
    type: 'Marathon',
    weeks: 1,
    path: 'plans/test_plan.yaml',
};

describe('PlanViewer', () => {
    beforeEach(() => {
        localStorage.clear();
        mockFetchPlan.mockReset();
        usePlanStore.setState({
            availablePlans: [planInfo],
            manifestLoaded: true,
            currentSchedule: null,
            selectedPlanId: 'test_plan',
            raceDate: new Date(2026, 5, 7),
            workoutLogs: {},
        });
    });

    it('fetches the selected plan, syncs the schedule, and renders its workouts', async () => {
        mockFetchPlan.mockResolvedValueOnce(plan);
        render(<PlanViewer />);

        await waitFor(() => expect(mockFetchPlan).toHaveBeenCalledWith('plans/test_plan.yaml'));
        expect(await screen.findByText('Run A')).toBeInTheDocument();
        expect(screen.getByText('Run B')).toBeInTheDocument();
        expect(screen.getByText('Run C')).toBeInTheDocument();
    });

    it('shows an error message when the plan fetch fails', async () => {
        const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        mockFetchPlan.mockRejectedValueOnce(new Error('network error'));

        render(<PlanViewer />);

        expect(await screen.findByText(/Couldn't load this plan/i)).toBeInTheDocument();
        consoleSpy.mockRestore();
    });
});
