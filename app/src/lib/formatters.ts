import { formatTime, type PaceZone, type TrainingPaces } from './paceCalculator';
import { KM_PER_MILE } from './constants';
import type { Distance } from '../types';

export const formatPlanLabel = (text: string, units: 'mi' | 'km'): string => {
    // Pattern: {mi_range:km_range} e.g. {8-9:13-14}
    return text.replace(/\{([0-9.-]+):([0-9.-]+)\}/g, (_, mi, km) => {
        return units === 'mi' ? mi : km;
    });
};

export const cleanPlanTitle = (title: string): string => {
    // Strips {mi_range:km_range} from workout titles, leaving only the workout name
    return title.replace(/\{[0-9.-]+:[0-9.-]+\}/g, '').replace(/\s+/g, ' ').trim();
};

/** Format a single workout's distance (exact miles, 1-decimal km, en-dash ranges). */
export const formatDistance = (dist?: Distance, units: 'mi' | 'km' = 'mi'): string | null => {
    if (dist === undefined) return null;
    const conv = (v: number) => (units === 'km' ? Math.round(v * KM_PER_MILE * 10) / 10 : v);
    if (typeof dist === 'number') {
        return `${conv(dist)} ${units}`;
    }
    return `${conv(dist[0])}–${conv(dist[1])} ${units}`;
};

export const formatPaceRange = (
    range: { min: number; max: number },
    units: 'mi' | 'km',
    includeUnit: boolean = false
): string => {
    const minVal = units === 'km' ? range.min : range.min * KM_PER_MILE;
    const maxVal = units === 'km' ? range.max : range.max * KM_PER_MILE;

    const base =
        range.min === range.max
            ? formatTime(minVal)
            : `${formatTime(minVal)} – ${formatTime(maxVal)}`;

    return includeUnit ? `${base} /${units}` : base;
};

export interface FormatZonePaceOptions {
    includeUnit?: boolean;
    /** Recovery runs are open-ended ("slower than X"): '>' in UI, 'slower than' in plain text/ICS. */
    recoveryStyle?: 'symbol' | 'words';
}

/** Format a training zone's pace range, including the open-ended Recovery rule. */
export const formatZonePace = (
    paces: TrainingPaces | undefined,
    zone: PaceZone | null | undefined,
    units: 'mi' | 'km',
    options: FormatZonePaceOptions = {}
): string | null => {
    if (!paces || !zone) return null;
    const range = paces[zone];
    if (!range) return null;

    const { includeUnit = false, recoveryStyle = 'symbol' } = options;
    if (zone === 'Recovery') {
        const prefix = recoveryStyle === 'words' ? 'slower than' : '>';
        return `${prefix} ${formatPaceRange({ min: range.min, max: range.min }, units, includeUnit)}`;
    }
    return formatPaceRange(range, units, includeUnit);
};

export const isRestWorkout = (workout: { title: string; tags?: string[] }): boolean =>
    workout.tags?.includes('Rest') === true || workout.title.toLowerCase().includes('rest');

export const isRaceWorkout = (workout: { title: string; tags?: string[] }): boolean =>
    workout.tags?.includes('Race') === true || workout.title.toLowerCase().includes('goal race');

/**
 * Training-zone colors — a sequential intensity ramp in the watch-display
 * vernacular (cool → hot). Order encodes effort: Recovery easiest, VO2 Max hardest.
 */
export const ZONE_COLORS: Record<string, string> = {
    'Recovery': '#5E7E9B',
    'General Aerobic': '#3F8E6D',
    'Long Run': '#2E6E54',
    'Marathon': '#D9A13B',
    'Lactate Threshold': '#CE5F2A',
    'VO2 Max': '#C3372C',
    'Race Equivalent': '#C3372C',
    'Speed 200m': '#94376E',
    'Speed 300m': '#94376E',
};

export const zoneColor = (zone: string | null | undefined): string | null =>
    zone ? ZONE_COLORS[zone] ?? null : null;

/**
 * Zones in ascending effort order (easiest first) — for legends.
 * Not to be confused with PaceChart's ZONE_LADDER_ORDER, which lists the
 * same zones fastest-first for the pace ladder display.
 */
export const ZONE_ORDER_ASCENDING = [
    'Recovery',
    'General Aerobic',
    'Long Run',
    'Marathon',
    'Lactate Threshold',
    'VO2 Max',
] as const;
