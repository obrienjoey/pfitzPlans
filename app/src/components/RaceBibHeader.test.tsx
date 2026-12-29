import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { RaceBibHeader } from './RaceBibHeader';
import { usePlanStore, selectWorkoutStatus } from '../store/usePlanStore';
import type { RenderedPlan } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

const buildSchedule = (): RenderedPlan => {
    const weekStart = new Date(2026, 2, 2);
    const workouts = Array.from({ length: 14 }, (_, i) => {
        const date = new Date(weekStart.getTime() + i * DAY_MS);
        return {
            title: 'LT Run',
            description: undefined,
            distance: [8, 10] as [number, number],
            tags: undefined,
            zone: undefined,
            date,
            dayOfWeek: date.getDay(),
        };
    });
    const weeks = [0, 1].map((w) => ({
        weekStart: new Date(weekStart.getTime() + w * 7 * DAY_MS),
        weekEnd: new Date(weekStart.getTime() + (w * 7 + 6) * DAY_MS),
        weeksToGoal: 2 - w,
        weekNumber: w + 1,
        workouts: workouts.slice(w * 7, w * 7 + 7),
    }));

    return {
        originalPlan: undefined,
        raceDate: new Date(2026, 2, 15),
        startDate: new Date(2026, 2, 2),
        weeks,
        fp: { planId: 'test_plan', raceDateKey: '2026-03-15' },
    };
};

afterEach(() => {
    vi.useRealTimers();
    usePlanStore.setState({ workoutLogs: {}, selectedPlanId: 'pfitz_18_55_4th' });
});

describe('RaceBibHeader', () => {
    it('shows the countdown numeral, race date, plan, and today’s workout mid-plan', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 2, 4, 8, 0));

        render(
            <RaceBibHeader
                schedule={buildSchedule()}
                planName="Test Plan"
                planType="Marathon"
                units="km"
                peakVolume={56}
            />,
        );

        expect(screen.getByLabelText('11 days to race')).toBeInTheDocument();
        expect(screen.getByText(/Sunday, March 15, 2026/)).toBeInTheDocument();
        expect(screen.getByText(/Test Plan/)).toBeInTheDocument();
        expect(screen.getByText('LT Run')).toBeInTheDocument();
        expect(screen.getByText(/Week 1 of 2/)).toBeInTheDocument();
        expect(screen.getByText(/peak 56 km/)).toBeInTheDocument();
    });

    it('announces the start before the plan begins', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 1, 20, 8, 0));

        render(
            <RaceBibHeader
                schedule={buildSchedule()}
                planName="Test Plan"
                planType="Marathon"
                units="mi"
            />,
        );

        expect(screen.getByText('No workout today')).toBeInTheDocument();
        expect(screen.getByText(/Starts Mon, Mar 2/)).toBeInTheDocument();
    });

    it('marks today done from the bib, wired to the shared workout log', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 2, 4, 8, 0)); // Wed of week 1 → w0/d2
        usePlanStore.setState({ selectedPlanId: 'test_plan', workoutLogs: {} });

        render(
            <RaceBibHeader
                schedule={buildSchedule()}
                planName="Test Plan"
                planType="Marathon"
                units="km"
            />,
        );

        fireEvent.click(screen.getByRole('button', { name: /Mark today's workout/ }));
        expect(selectWorkoutStatus(0, 2)(usePlanStore.getState())).toBe('completed');
        expect(screen.getByRole('button', { name: /Undo today/ })).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /Undo today/ }));
        expect(selectWorkoutStatus(0, 2)(usePlanStore.getState())).toBe('none');
    });
});
