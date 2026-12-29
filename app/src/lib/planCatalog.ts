import type { PlanInfo } from '../types';
import { KM_PER_MILE } from './constants';

/**
 * Does this plan fit a runner currently covering `baseMi` miles/week?
 * Structured YAML fields only (startingMi/peakMi): the plan starts at or
 * below their base, and the base is not already above the plan's peak
 * (which would make it too easy to build fitness from).
 */
export const planFitsBase = (plan: PlanInfo, baseMi: number | null): boolean => {
    if (baseMi == null || plan.startingMi == null || plan.peakMi == null) return false;
    return plan.startingMi <= baseMi && baseMi <= plan.peakMi;
};

/** Format a weekly mileage figure in the runner's chosen unit. */
export const formatWeeklyVolume = (mi: number, units: 'mi' | 'km' = 'mi'): string => {
    const val = units === 'km' ? Math.round(mi * KM_PER_MILE) : mi;
    return `${val} ${units}/wk`;
};

/**
 * Format a plan's shortName in the runner's chosen unit.
 * Converts trailing mileage labels like "18 weeks · up to 55 mi" to
 * "18 weeks · up to 89 km" when km is selected.
 */
export const formatPlanShortName = (plan: PlanInfo, units: 'mi' | 'km' = 'mi'): string => {
    const base = plan.shortName ?? plan.name;
    if (units !== 'km') return base;
    return base
        .replace(
            /(\d+)\s*([–-])\s*(\d+)\s*mi\b/gi,
            (_, lo: string, dash: string, hi: string) =>
                `${Math.round(Number(lo) * KM_PER_MILE)}${dash}${Math.round(Number(hi) * KM_PER_MILE)} km`,
        )
        .replace(/(\d+)\s*mi\b/gi, (_, num: string) => `${Math.round(Number(num) * KM_PER_MILE)} km`);
};

/** Structured footer line, e.g. "13 weeks · starts 30 mi/wk · peaks 40 mi/wk". */
export const structuredMeta = (plan: PlanInfo, units: 'mi' | 'km' = 'mi'): string => {
    const parts = [`${plan.weeks} weeks`];
    if (plan.startingMi != null) parts.push(`starts ${formatWeeklyVolume(plan.startingMi, units)}`);
    if (plan.peakMi != null) parts.push(`peaks ${formatWeeklyVolume(plan.peakMi, units)}`);
    return parts.join(' · ');
};
