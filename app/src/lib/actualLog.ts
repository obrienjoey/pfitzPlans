import { calculateWeeklyVolume } from './calculator';
import type { RenderedWeek } from '../types';
import type { WorkoutStatus } from '../store/usePlanStore';

/**
 * Logged mileage from the per-workout completion toggles (Completed /
 * Modified / Skipped, stored as `workoutLogs` in usePlanStore, keyed by
 * plan/week/day). `completedVolumeForWeek()` derives logged mileage from
 * those toggles plus planned distances, so MileageChart and WeekCard can
 * overlay planned-vs-logged without any extra data entry.
 *
 * This module previously also carried a reserved Phase-2 model for manual
 * actual entries (date-keyed distance/time helpers). Nothing imported it,
 * so it was removed as dead code — recoverable from git history if manual
 * actuals logging is ever designed against the store.
 */

/** Storage key for a workout toggle — must match usePlanStore.setWorkoutStatus. */
export const logKey = (planId: string, weekIndex: number, dayIndex: number): string =>
    `${planId}-w${weekIndex}-d${dayIndex}`;

/** Toggle states that count toward logged mileage (skipped / untoggled do not). */
const LOGGED_STATUSES: ReadonlySet<WorkoutStatus> = new Set(['completed', 'modified']);

/**
 * Logged mileage for one week, derived from the completion toggles: every
 * workout marked completed/modified counts at its planned distance.
 * Delegates to `calculateWeeklyVolume` on the logged subset so rounding and
 * unit conversion are identical to the planned totals.
 */
export const completedVolumeForWeek = (
    week: RenderedWeek,
    weekIndex: number,
    planId: string,
    workoutLogs: Record<string, WorkoutStatus>,
    units: 'mi' | 'km'
): number => {
    const loggedOnly: RenderedWeek = {
        ...week,
        workouts: week.workouts.filter((_, dayIndex) => {
            const status = workoutLogs[logKey(planId, weekIndex, dayIndex)];
            return !!status && LOGGED_STATUSES.has(status);
        }),
    };
    return calculateWeeklyVolume(loggedOnly, units).average;
};
