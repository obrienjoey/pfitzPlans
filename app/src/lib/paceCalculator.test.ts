import { describe, it, expect } from 'vitest';
import { calculateTrainingPaces, to10KEquivalent, formatTime, formatTimeHMS, parseTimeString, getPaceZone, isValidRaceDistance, isQualityWorkout, getFrrRangeStatus, FRR_MIN_K10, FRR_MAX_K10 } from './paceCalculator';

describe('paceCalculator', () => {
    describe('parseTimeString', () => {
        it('parses "3:00" correctly', () => {
            expect(parseTimeString('3:00')).toBe(180);
        });
        it('parses "1:30:00" correctly', () => {
            expect(parseTimeString('1:30:00')).toBe(5400);
        });
        it('returns null for invalid strings', () => {
            expect(parseTimeString('invalid')).toBeNull();
        });
        it('rejects zero, negatives, bad seconds, and >24h', () => {
            expect(parseTimeString('0:00')).toBeNull();
            expect(parseTimeString('0:00:00')).toBeNull();
            expect(parseTimeString('-1:00')).toBeNull();
            expect(parseTimeString('1:75')).toBeNull();
            expect(parseTimeString('1:00:75')).toBeNull();
            expect(parseTimeString('25:00:00')).toBeNull();
            expect(parseTimeString('')).toBeNull();
            expect(parseTimeString('abc')).toBeNull();
        });
    });

    describe('isValidRaceDistance', () => {
        it('accepts the five known distances and rejects the rest', () => {
            expect(isValidRaceDistance('5K')).toBe(true);
            expect(isValidRaceDistance('Marathon')).toBe(true);
            expect(isValidRaceDistance('10 Miles')).toBe(false);
            expect(isValidRaceDistance('')).toBe(false);
            expect(isValidRaceDistance(undefined)).toBe(false);
        });
    });

    describe('getFrrRangeStatus', () => {
        it('flags times outside the lookup table', () => {
            expect(getFrrRangeStatus(FRR_MIN_K10 - 1)).toBe('low');
            expect(getFrrRangeStatus(FRR_MAX_K10 + 1)).toBe('high');
            expect(getFrrRangeStatus((FRR_MIN_K10 + FRR_MAX_K10) / 2)).toBe('in-range');
        });
    });

    describe('formatTime', () => {
        it('formats 180 seconds as "3:00"', () => {
            expect(formatTime(180)).toBe('3:00');
        });
        it('formats 3605 seconds as "60:05"', () => {
            expect(formatTime(3605)).toBe('60:05');
        });
    });
    
    describe('formatTimeHMS', () => {
        it('formats 5400 seconds as "1:30:00"', () => {
            expect(formatTimeHMS(5400)).toBe('1:30:00');
        });
        it('formats 180 seconds as "3:00"', () => {
            expect(formatTimeHMS(180)).toBe('3:00');
        });
    });

    describe('getPaceZone', () => {
        it('identifies Recovery runs', () => {
            expect(getPaceZone('Recovery Run')).toBe('Recovery');
        });
        it('identifies General Aerobic runs', () => {
            expect(getPaceZone('General Aerobic + Speed')).toBe('General Aerobic');
        });
        it('identifies Long Runs', () => {
            expect(getPaceZone('Long Run 15 mi')).toBe('Long Run');
        });
        it('identifies Lactate Threshold', () => {
            expect(getPaceZone('Lactate Threshold interval')).toBe('Lactate Threshold');
        });
        it('uses explicit zone when provided', () => {
            expect(getPaceZone('Some Random Title', [], 'VO2 Max')).toBe('VO2 Max');
        });
    });

    describe('isQualityWorkout', () => {
        it('counts explicit quality zones', () => {
            expect(isQualityWorkout('Anything', [], 'Lactate Threshold')).toBe(true);
            expect(isQualityWorkout('Anything', [], 'VO2 Max')).toBe(true);
            expect(isQualityWorkout('Anything', [], 'Marathon')).toBe(true);
            expect(isQualityWorkout('Anything', [], 'Race Equivalent')).toBe(true);
        });

        it('does not count explicit easy zones, even with quality-sounding tags', () => {
            // Zone precedence: a General Aerobic day stays aerobic despite strides/speed work.
            expect(isQualityWorkout('Gen-aerobic + speed', [], 'General Aerobic')).toBe(false);
            expect(isQualityWorkout('Easy Run', ['speed'], 'Recovery')).toBe(false);
            expect(isQualityWorkout('Long Run', [], 'Long Run')).toBe(false);
        });

        it('resolves zones from titles when none is explicit', () => {
            expect(isQualityWorkout('LT 8-9')).toBe(true);
            expect(isQualityWorkout('Marathon-pace run')).toBe(true);
            expect(isQualityWorkout('Gen-aerobic 8-10')).toBe(false);
            expect(isQualityWorkout('Recovery 4-5')).toBe(false);
        });

        it('counts tune-up races via the fallback heuristic (getPaceZone leaves them unzoned)', () => {
            expect(getPaceZone('Tune-up 10K')).toBeNull();
            expect(isQualityWorkout('Tune-up 10K')).toBe(true);
        });

        it('does not count rest or plain aerobic titles', () => {
            expect(isQualityWorkout('Rest')).toBe(false);
            expect(isQualityWorkout('Rest or cross-train')).toBe(false);
        });
    });

    describe('pace calculations', () => {
        it('calculates 10K equivalent correctly', () => {
            const t10 = to10KEquivalent({ distance: '5K', timeSeconds: 1200 });
            expect(t10).toBeCloseTo(1200 / 0.4808, 1);
        });
        
        it('calculates marathon training paces', () => {
            const res = calculateTrainingPaces({ distance: '10K', timeSeconds: 2400 }, 'Marathon');
            expect(res.t10).toBe(2400);
            
            // 40:00 10K = 4:00/km
            expect(res.paces['Marathon'].min).toBeCloseTo((2400 * 4.68) / 42.195, 1);
            
            expect(res.paces['Lactate Threshold'].min).toBeCloseTo(2400 / 10 + 10, 1);
            expect(res.paces['Lactate Threshold'].max).toBeCloseTo(2400 / 10 + 15, 1);
        });
    });
});
