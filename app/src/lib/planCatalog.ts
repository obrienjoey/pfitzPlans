import type { PlanInfo } from '../types';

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

/** Structured footer line, e.g. "13 weeks · starts 30 mi/wk · peaks 40 mi/wk". */
export const structuredMeta = (plan: PlanInfo): string => {
    const parts = [`${plan.weeks} weeks`];
    if (plan.startingMi != null) parts.push(`starts ${plan.startingMi} mi/wk`);
    if (plan.peakMi != null) parts.push(`peaks ${plan.peakMi} mi/wk`);
    return parts.join(' · ');
};
