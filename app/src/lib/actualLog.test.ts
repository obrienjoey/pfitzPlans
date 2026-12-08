import { describe, it, expect } from 'vitest';
import { completedVolumeForWeek, logKey } from './actualLog';
import { calculateWeeklyVolume } from './calculator';
import type { RenderedWeek } from '../types';

describe('actualLog', () => {
    describe('completedVolumeForWeek', () => {
        const week = {
            weekStart: new Date('2026-06-01'),
            weekEnd: new Date('2026-06-07'),
            weeksToGoal: 2,
            weekNumber: 1,
            workouts: [
                { title: 'LT Run', distance: [12, 14], date: new Date('2026-06-01'), dayOfWeek: 0 },
                { title: 'Easy Run', distance: 10, date: new Date('2026-06-02'), dayOfWeek: 1 },
                { title: 'Rest', date: new Date('2026-06-03'), dayOfWeek: 2 },
            ],
        } as RenderedWeek;

        it('builds the same key format as usePlanStore.setWorkoutStatus', () => {
            expect(logKey('planA', 0, 0)).toBe('planA-w0-d0');
        });

        it('sums planned distance for completed and modified workouts only', () => {
            const logs = {
                [logKey('planA', 0, 0)]: 'completed',
                [logKey('planA', 0, 1)]: 'modified',
            } as Record<string, 'completed' | 'modified'>;
            // (12+14)/2 + 10 = 23 mi
            expect(completedVolumeForWeek(week, 0, 'planA', logs, 'mi')).toBe(23);
        });

        it('ignores skipped and untoggled workouts', () => {
            const logs = { [logKey('planA', 0, 0)]: 'skipped' } as Record<string, 'skipped'>;
            expect(completedVolumeForWeek(week, 0, 'planA', logs, 'mi')).toBe(0);
            expect(completedVolumeForWeek(week, 0, 'planA', {}, 'mi')).toBe(0);
        });

        it('converts to display units like the planned totals', () => {
            const logs = { [logKey('planA', 0, 1)]: 'completed' } as Record<string, 'completed'>;
            // 10 mi -> km
            expect(completedVolumeForWeek(week, 0, 'planA', logs, 'km')).toBe(16.1);
        });

        it('matches the planned average when the whole week is logged', () => {
            const logs = {
                [logKey('planA', 0, 0)]: 'completed',
                [logKey('planA', 0, 1)]: 'completed',
            } as Record<string, 'completed'>;
            expect(completedVolumeForWeek(week, 0, 'planA', logs, 'mi'))
                .toBe(calculateWeeklyVolume(week, 'mi').average);
        });
    });
});
