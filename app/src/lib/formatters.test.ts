import { describe, it, expect } from 'vitest';
import {
    formatPlanLabel,
    cleanPlanTitle,
    formatDistance,
    formatPaceRange,
    formatZonePace,
    isRestWorkout,
    isRaceWorkout,
    zoneColor,
    ZONE_ORDER_ASCENDING,
} from './formatters';
import type { TrainingPaces } from './paceCalculator';

describe('formatters', () => {
    describe('formatPlanLabel', () => {
        it('replaces ranges with miles', () => {
            const input = 'Run {8:13} miles';
            expect(formatPlanLabel(input, 'mi')).toBe('Run 8 miles');
        });
        it('replaces ranges with km', () => {
            const input = 'Run {8:13} miles';
            expect(formatPlanLabel(input, 'km')).toBe('Run 13 miles');
        });
        it('handles multiple replacements', () => {
            const input = '{5:8} to {10:16}';
            expect(formatPlanLabel(input, 'mi')).toBe('5 to 10');
            expect(formatPlanLabel(input, 'km')).toBe('8 to 16');
        });
        it('leaves text without patterns alone', () => {
            expect(formatPlanLabel('Rest Day', 'mi')).toBe('Rest Day');
        });
    });

    describe('cleanPlanTitle', () => {
        it('strips distance bracket from title', () => {
            expect(cleanPlanTitle('LT {8-9:13-14}')).toBe('LT');
            expect(cleanPlanTitle('Gen-aerobic {8-10:13-16}')).toBe('Gen-aerobic');
            expect(cleanPlanTitle('General aerobic + speed {6:10}')).toBe('General aerobic + speed');
        });
        it('leaves clean titles unchanged', () => {
            expect(cleanPlanTitle('Rest or cross-train')).toBe('Rest or cross-train');
            expect(cleanPlanTitle('Goal Race')).toBe('Goal Race');
        });
    });

    describe('formatDistance', () => {
        it('preserves exact miles and rounds km to 1 decimal', () => {
            expect(formatDistance(13.1, 'mi')).toBe('13.1 mi');
            expect(formatDistance(10, 'km')).toBe('16.1 km');
        });

        it('formats distance ranges with an en-dash', () => {
            expect(formatDistance([8, 10], 'mi')).toBe('8–10 mi');
            expect(formatDistance([8, 10], 'km')).toBe('12.9–16.1 km');
        });

        it('returns null when distance is undefined', () => {
            expect(formatDistance(undefined, 'mi')).toBeNull();
        });
    });

    describe('formatPaceRange & formatZonePace', () => {
        const samplePaces: TrainingPaces = {
            'VO2 Max': { min: 220, max: 230 },
            'Lactate Threshold': { min: 240, max: 255 }, // 4:00 – 4:15 /km
            'Marathon': { min: 270, max: 270 },          // 4:30 /km
            'Long Run': { min: 290, max: 315 },
            'General Aerobic': { min: 300, max: 325 },
            'Recovery': { min: 330, max: 360 },          // > 5:30 /km
        };

        it('formats single and range paces in km and mi', () => {
            expect(formatPaceRange({ min: 240, max: 255 }, 'km')).toBe('4:00 – 4:15');
            expect(formatPaceRange({ min: 240, max: 255 }, 'km', true)).toBe('4:00 – 4:15 /km');
            expect(formatPaceRange({ min: 270, max: 270 }, 'km', true)).toBe('4:30 /km');
            expect(formatPaceRange({ min: 300, max: 300 }, 'mi', true)).toBe('8:03 /mi');
        });

        it('applies the open-ended Recovery rule in both symbol and words styles', () => {
            expect(formatZonePace(samplePaces, 'Recovery', 'km')).toBe('> 5:30');
            expect(formatZonePace(samplePaces, 'Recovery', 'km', { includeUnit: true })).toBe('> 5:30 /km');
            expect(
                formatZonePace(samplePaces, 'Recovery', 'km', { includeUnit: true, recoveryStyle: 'words' })
            ).toBe('slower than 5:30 /km');
        });

        it('formats non-recovery zones and returns null when paces or zone are missing', () => {
            expect(formatZonePace(samplePaces, 'Lactate Threshold', 'km', { includeUnit: true })).toBe('4:00 – 4:15 /km');
            expect(formatZonePace(samplePaces, 'Marathon', 'km')).toBe('4:30');
            expect(formatZonePace(undefined, 'Marathon', 'km')).toBeNull();
            expect(formatZonePace(samplePaces, null, 'km')).toBeNull();
            expect(formatZonePace(samplePaces, 'Race Equivalent', 'km')).toBeNull();
        });
    });

    describe('workout predicates', () => {
        it('detects rest workouts by tag or title', () => {
            expect(isRestWorkout({ title: 'Off', tags: ['Rest'] })).toBe(true);
            expect(isRestWorkout({ title: 'Rest or cross-train' })).toBe(true);
            expect(isRestWorkout({ title: 'Recovery 5 mi' })).toBe(false);
        });

        it('detects race workouts by tag or title', () => {
            expect(isRaceWorkout({ title: 'Marathon', tags: ['Race'] })).toBe(true);
            expect(isRaceWorkout({ title: '10K Goal Race' })).toBe(true);
            expect(isRaceWorkout({ title: 'Marathon Pace 12 mi' })).toBe(false);
        });
    });

    describe('zoneColor', () => {
        it('returns a color for known zones and null otherwise', () => {
            for (const zone of ZONE_ORDER_ASCENDING) {
                expect(zoneColor(zone)).toMatch(/^#[0-9A-Fa-f]{6}$/);
            }
            expect(zoneColor(null)).toBeNull();
            expect(zoneColor(undefined)).toBeNull();
            expect(zoneColor('Unknown')).toBeNull();
        });
    });
});
