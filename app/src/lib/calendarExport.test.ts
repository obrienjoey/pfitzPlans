import { describe, it, expect } from 'vitest';
import { buildCalendarFile } from './calendarExport';
import type { RenderedPlan } from '../types';

const schedule: RenderedPlan = {
    raceDate: new Date('2026-06-14'),
    startDate: new Date('2026-06-01'),
    fp: { planId: 'test', raceDateKey: '2026-06-14' },
    weeks: [
        {
            weekStart: new Date('2026-06-01'),
            weekEnd: new Date('2026-06-07'),
            weeksToGoal: 2,
            weekNumber: 1,
            workouts: [
                { title: 'Rest or cross-train', date: new Date('2026-06-01'), dayOfWeek: 1 },
                {
                    title: 'LT Run, with strides; easy',
                    description: '8 mi with 20 minutes at LT pace',
                    distance: 8,
                    zone: 'Lactate Threshold',
                    date: new Date('2026-06-02'),
                    dayOfWeek: 2,
                },
            ],
        },
    ],
};

describe('buildCalendarFile', () => {
    it('exports non-rest workouts as all-day events and skips rest days', () => {
        const ics = buildCalendarFile(schedule, { planName: 'Test Plan', units: 'mi' });
        expect(ics).toContain('BEGIN:VCALENDAR');
        expect(ics).toContain('END:VCALENDAR');
        expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
        expect(ics).not.toContain('Rest or cross-train');
        expect(ics).toContain('DTSTART;VALUE=DATE:20260602');
        expect(ics).toContain('DTEND;VALUE=DATE:20260603');
    });

    it('escapes commas and semicolons in event text', () => {
        const ics = buildCalendarFile(schedule, { planName: 'Test Plan', units: 'mi' });
        expect(ics).toContain('LT Run\\, with strides\\; easy');
    });

    it('includes the pace target when paces are provided', () => {
        const ics = buildCalendarFile(schedule, {
            planName: 'Test Plan',
            units: 'km',
            paces: {
                'VO2 Max': { min: 240, max: 250 },
                'Lactate Threshold': { min: 270, max: 280 },
                'General Aerobic': { min: 300, max: 320 },
                'Long Run': { min: 310, max: 340 },
                'Marathon': { min: 290, max: 300 },
                Recovery: { min: 340, max: 370 },
            },
        });
        expect(ics).toContain('Pace:');
        expect(ics).toContain('/km');
    });
});
