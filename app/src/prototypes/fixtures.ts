/**
 * PROTOTYPE FIXTURES — throwaway, shared across the three quick-win prototypes.
 * No persistence, no store writes. Delete with the whole prototypes/ folder.
 */
import { addDays, format, startOfWeek } from 'date-fns';
import { FALLBACK_PLANS } from '../store/usePlanStore';
import { calculateTrainingPaces, formatTimeHMS, parseTimeString, type TrainingPaces } from '../lib/paceCalculator';
import { formatPaceRange } from '../lib/formatters';
import type { PlanInfo } from '../types';

export const PLANS: PlanInfo[] = FALLBACK_PLANS;
export const TYPE_ORDER = ['5K', '10K', 'Half Marathon', 'Marathon'] as const;
export type GoalType = (typeof TYPE_ORDER)[number];

export const planById = (id: string): PlanInfo | undefined => PLANS.find((p) => p.id === id);

export const specLine = (p: PlanInfo): string =>
    `${p.weeks} weeks · starts ${p.startingMi ?? '?'} mi/wk · peaks ${p.peakMi ?? '?'} mi/wk`;

/** One honest differentiator sentence, not a sliced citation. */
export const whoFor = (p: PlanInfo): string => {
    const m = p.description?.match(/runners who have been training ([^.]+)\./i);
    if (m) return `For runners training ${m[1].trim()}.`;
    if (p.startingMi != null && p.peakMi != null) return `Builds from ${p.startingMi} to ${p.peakMi} mi/wk over ${p.weeks} weeks.`;
    return `${p.type} plan, ${p.weeks} weeks.`;
};

export const suggestedRaceDate = (weeks: number): Date => {
    const target = addDays(new Date(), weeks * 7);
    const steps = target.getDay() === 0 ? 0 : 7 - target.getDay();
    return addDays(target, steps);
};

/** Live pace preview for a typed result; null while unparseable. */
export const previewFor = (distance: string, time: string, planType: string) => {
    const secs = parseTimeString(time);
    if (secs == null) return null;
    try {
        const result = calculateTrainingPaces(
            { distance: distance as '5K' | '10K' | 'Half Marathon' | 'Marathon', timeSeconds: secs },
            planType as 'Marathon',
        );
        const goalKey = planType === 'Half Marathon' ? 'Half Marathon' : planType === '5K' ? '5K' : planType === '10K' ? '10K' : 'Marathon';
        return { paces: result.paces, goalTime: formatTimeHMS(result.equivalents[goalKey as keyof typeof result.equivalents]) };
    } catch {
        return null;
    }
};

export const paceText = (paces: TrainingPaces | undefined, zone: keyof TrainingPaces, units: 'mi' | 'km'): string => {
    const range = paces?.[zone];
    if (!range) return '—';
    const body = zone === 'Recovery' ? `> ${formatPaceRange({ min: range.min, max: range.min }, units)}` : formatPaceRange(range, units);
    return `${body} /${units}`;
};

/* ── Proto 2/3 fixture: a real-shaped current week, anchored to today ── */

export interface FixtureDay {
    date: Date;
    label: string; // "Tue 9"
    title: string;
    detail: string;
    distance: string;
    zone: 'Recovery' | 'General Aerobic' | 'Long Run' | 'Lactate Threshold' | 'VO2 Max' | 'Marathon';
    isRest?: boolean;
    isToday: boolean;
}

const DAY_TEMPLATES: Array<Omit<FixtureDay, 'date' | 'label' | 'isToday'>> = [
    { title: 'Rest or cross-train', detail: '', distance: '—', zone: 'Recovery', isRest: true },
    { title: 'Gen-aerobic', detail: 'Easy aerobic running, conversational.', distance: '8–10 mi', zone: 'General Aerobic' },
    { title: 'Recovery', detail: 'Slower than your general aerobic pace.', distance: '4–5 mi', zone: 'Recovery' },
    { title: 'LT', detail: 'with 20–25 minutes at LT pace, plus warm-up and cool-down.', distance: '8–9 mi', zone: 'Lactate Threshold' },
    { title: 'Rest or cross-train', detail: '', distance: '—', zone: 'Recovery', isRest: true },
    { title: 'Recovery', detail: 'Slower than your general aerobic pace.', distance: '4–5 mi', zone: 'Recovery' },
    { title: 'Med-long run', detail: 'Steady aerobic long run with marathon-pace finish over the final miles.', distance: '11–12 mi', zone: 'Long Run' },
];

export interface FixtureWeek {
    weekNumber: number;
    start: Date;
    end: Date;
    volume: string;
    quality: number;
    weeksToGo: number;
    days: FixtureDay[];
}

export const buildFixtureWeeks = (): { weeks: FixtureWeek[]; todayIndex: number; daysToRace: number } => {
    const now = new Date();
    const monday = startOfWeek(now, { weekStartsOn: 1 });
    const todayIndex = Math.round((new Date(now.toDateString()).getTime() - monday.getTime()) / 86_400_000);

    const mkWeek = (weekNumber: number, weeksToGo: number, volume: string, quality: number, makeTodayLt: boolean): FixtureWeek => {
        const start = addDays(monday, (weekNumber - 7) * 7);
        const days = DAY_TEMPLATES.map((t, i) => {
            const isToday = makeTodayLt && i === todayIndex;
            // Fixture hygiene: if today was forced to LT, demote the template LT
            // so the sheet never shows back-to-back quality days.
            const demoted = makeTodayLt && !isToday && t.title === 'LT'
                ? { ...t, title: 'Gen-aerobic', detail: 'Easy aerobic running, conversational.', distance: '8–10 mi', zone: 'General Aerobic' as const }
                : t;
            const applied = isToday
                ? { title: 'LT', detail: 'with 20–25 minutes at LT pace, plus warm-up and cool-down.', distance: '8–9 mi', zone: 'Lactate Threshold' as const }
                : demoted;
            const date = addDays(start, i);
            return { ...applied, date, label: format(date, 'EEE d'), isToday };
        });
        return { weekNumber, start, end: addDays(start, 6), volume, quality, weeksToGo, days };
    };

    return {
        weeks: [
            mkWeek(6, 12, '40–45 mi', 1, false),
            mkWeek(7, 11, '42–48 mi', 1, true),
            mkWeek(8, 10, '45–51 mi', 2, false),
        ],
        todayIndex,
        daysToRace: 74,
    };
};

export const scrollToId = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};
