/**
 * PROTOTYPE (throwaway) — non-component shared logic for the P0 variants:
 * honest landing-form state (empty result, suggested-but-unset race date)
 * and the pace preview derived from what the runner actually typed.
 */
import { useMemo, useState } from 'react';
import { addWeeks, addDays, startOfDay } from 'date-fns';
import { usePlanStore, type RaceInputState } from '../../store/usePlanStore';
import type { PlanInfo } from '../../config';
import {
    VALID_RACE_DISTANCES,
    calculateTrainingPaces,
    parseTimeString,
    type TrainingPaces,
    type EquivalentTimes,
} from '../../lib/paceCalculator';

export type ProtoDistance = (typeof VALID_RACE_DISTANCES)[number];
export interface ProtoPreview { paces: TrainingPaces; equivalents: EquivalentTimes }

/** App's suggested-date rule: same weekday `weeks` out, rolled to Sunday. */
export const suggestedRaceDate = (weeks: number): Date => {
    const target = addWeeks(startOfDay(new Date()), weeks);
    const day = target.getDay();
    const steps = day === 0 ? 0 : 7 - day;
    return addDays(target, steps);
};

/**
 * Landing form state with honest defaults: the result starts EMPTY (no preset
 * time is presented as the runner's), and the race date is unset — a computed
 * suggestion is offered explicitly and only applied on Build.
 */
export function useProtoLandingForm() {
    const availablePlans = usePlanStore((s) => s.availablePlans);
    const storePlanId = usePlanStore((s) => s.selectedPlanId);
    const storeUnits = usePlanStore((s) => s.units);

    const [planId, setPlanId] = useState(storePlanId);
    const [distance, setDistance] = useState<ProtoDistance>('10K');
    const [timeText, setTimeText] = useState('');
    const [raceDate, setRaceDate] = useState<Date | null>(null);
    const [units, setUnits] = useState<'mi' | 'km'>(storeUnits);

    const planInfo: PlanInfo | undefined = availablePlans.find((p) => p.id === planId);
    const suggestedDate = useMemo(
        () => suggestedRaceDate(planInfo?.weeks ?? 18),
        [planInfo?.weeks],
    );
    const effectiveDate = raceDate ?? suggestedDate;

    const seconds = parseTimeString(timeText);
    const preview: ProtoPreview | null = useMemo(() => {
        if (seconds == null) return null;
        try {
            return calculateTrainingPaces(
                { distance, timeSeconds: seconds },
                planInfo?.type ?? 'Marathon',
            );
        } catch {
            return null;
        }
    }, [seconds, distance, planInfo?.type]);

    const missing: string[] = [];
    if (seconds == null) missing.push('enter a recent finish time');

    const build = () => {
        if (seconds == null) return;
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        const time = `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        const state = usePlanStore.getState();
        state.setPlanId(planId);
        state.setUnits(units);
        state.setRaceInput({ distance, time } satisfies RaceInputState);
        state.setRaceDate(effectiveDate);
    };

    return {
        planId, setPlanId, distance, setDistance, timeText, setTimeText,
        raceDate, setRaceDate, units, setUnits,
        planInfo, suggestedDate, effectiveDate, preview, seconds, missing, build,
    };
}

export const protoLabelCls = 'block text-xs font-semibold text-ink mb-1.5';
export const protoControlCls =
    'w-full bg-paper border border-rule hover:border-pencil/60 rounded-none px-3 py-2 font-data text-sm text-ink outline-none transition-colors';
