import type { ReactNode } from 'react';
import { format } from 'date-fns';
import clsx from 'clsx';
import type { RenderedPlan, Distance } from '../types';
import { cleanPlanTitle, formatPaceRange, formatPlanLabel } from '../lib/formatters';
import { KM_PER_MILE } from '../lib/constants';
import { getPaceZone, type TrainingPaces, type PaceZone } from '../lib/paceCalculator';
import { zoneColor } from '../lib/zoneColors';
import { getTodayContext } from '../lib/todayContext';
import { usePlanStore } from '../store/usePlanStore';

interface RaceBibHeaderProps {
    schedule: RenderedPlan;
    planName: string;
    planType: string;
    units: 'mi' | 'km';
    peakVolume?: number;
    /** Computed training paces for the compact pace strip + today's chips. */
    paces?: TrainingPaces;
    /** Quiet plan actions (export/share/start over) rendered in the bib footer. */
    children?: ReactNode;
}

const formatDistance = (dist?: Distance, units: 'mi' | 'km' = 'mi'): string | null => {
    if (dist === undefined) return null;
    const conv = (v: number) => (units === 'km' ? Math.round(v * KM_PER_MILE * 10) / 10 : v);
    return typeof dist === 'number' ? `${conv(dist)} ${units}` : `${conv(dist[0])}–${conv(dist[1])} ${units}`;
};

const paceLabel = (paces: TrainingPaces | undefined, zone: PaceZone | null, units: 'mi' | 'km'): string | null => {
    if (!paces || !zone) return null;
    const range = paces[zone];
    if (!range) return null;
    const body = zone === 'Recovery'
        ? `> ${formatPaceRange({ min: range.min, max: range.min }, units)}`
        : formatPaceRange(range, units);
    return `${body} /${units}`;
};

const STRIP_ZONES: Array<{ key: PaceZone; short: string }> = [
    { key: 'Lactate Threshold', short: 'LT' },
    { key: 'VO2 Max', short: 'VO₂' },
    { key: 'Marathon', short: 'Marathon' },
    { key: 'Long Run', short: 'Long' },
    { key: 'Recovery', short: 'Recovery' },
];

/**
 * RaceBibHeader — the plan page's top, as an ACTION card (variant A fold-in):
 * a countdown bib whose right half is today's workout — prescription, pace
 * and distance chips, a real "Mark today done" toggle wired to the same
 * workout log the week sheets use, and a jump link to this week's sheet.
 * The perforated tear-off edge and the compact pace strip stay as the bib's
 * signature; full pace/volume reference now lives below the weeks.
 */
export const RaceBibHeader = ({
    schedule,
    planName,
    planType,
    units,
    peakVolume,
    paces,
    children,
}: RaceBibHeaderProps) => {
    const ctx = getTodayContext(schedule);
    const { daysToRace } = ctx;

    const setWorkoutStatus = usePlanStore((s) => s.setWorkoutStatus);
    const todayStatus = usePlanStore((s) => {
        if (ctx.weekIndex < 0 || ctx.dayIndex < 0) return 'none';
        return s.workoutLogs[`${s.selectedPlanId}-w${ctx.weekIndex}-d${ctx.dayIndex}`] || 'none';
    });

    const eyebrow = daysToRace < 0 ? 'Race finished' : daysToRace === 0 ? 'Race day' : 'Days to race';
    const workout = ctx.workout;
    const isRest = !!workout && (workout.tags?.includes('Rest') || workout.title.toLowerCase().includes('rest'));
    const todayLabel = !workout
        ? ctx.weekIndex >= 0
            ? 'Rest today'
            : 'No workout today'
        : cleanPlanTitle(workout.title);
    const todaySub = daysToRace < 0 ? (
        <span>Plan complete. Nice work getting to the start line.</span>
    ) : ctx.weekIndex >= 0 ? (
        <>
            <span className="whitespace-nowrap">Week {ctx.currentWeekNumber} of {schedule.weeks.length}</span>
            <span className="border-l border-rule pl-2 whitespace-nowrap">{ctx.elapsedPct}% of the plan done</span>
        </>
    ) : (
        <>
            <span className="whitespace-nowrap">Starts {format(schedule.startDate, 'EEE, MMM d')}</span>
            <span className="border-l border-rule pl-2 whitespace-nowrap">{schedule.weeks.length} weeks</span>
        </>
    );

    const zone = workout ? getPaceZone(workout.title, workout.tags, workout.zone as PaceZone) : null;
    const todayPace = paceLabel(paces, zone, units);
    const todayDistance = workout && !isRest ? formatDistance(workout.distance, units) : null;
    const canLog = !!workout && !isRest && ctx.weekIndex >= 0 && ctx.dayIndex >= 0;
    const isDone = canLog && todayStatus === 'completed';
    const jumpWeekIndex = ctx.weekIndex >= 0 ? ctx.weekIndex : 0;

    const jumpToWeek = () => {
        document.getElementById(`week-card-${jumpWeekIndex}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    return (
        <section aria-label="Race countdown" className="bg-card border border-rule shadow-sm overflow-hidden">
            <div className="h-1.5 bg-marker" aria-hidden="true" />
            <div className="px-4 sm:px-8 py-5 sm:py-6 grid gap-5 md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-start">
                <div className="min-w-0">
                    <p className="text-xs font-bold text-pencil">{eyebrow}</p>
                    <p className="font-display font-bold leading-none tabular-nums text-ink text-7xl sm:text-8xl mt-1" aria-label={`${daysToRace < 0 ? 'Race finished' : `${daysToRace} days to race`}`}>
                        <span aria-hidden="true">{daysToRace < 0 ? '—' : daysToRace}</span>
                    </p>
                    <p className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-pencil">
                        <span className="font-data tabular-nums whitespace-nowrap">{format(schedule.raceDate, 'EEEE, MMMM d, yyyy')}</span>
                        <span className="border-l border-rule pl-2.5" data-testid="today-plan-name">{planName}</span>
                    </p>
                </div>

                <div className="min-w-0 md:border-l md:border-rule md:pl-6">
                    <p className="text-xs font-bold text-marker">
                        Today · {format(new Date(), 'EEEE, MMM d')}
                    </p>
                    <p className="font-display font-semibold text-3xl sm:text-4xl text-ink leading-tight mt-1">{todayLabel}</p>
                    {workout?.description && !isRest && (
                        <p className="text-sm text-pencil mt-1.5 max-w-[55ch] leading-relaxed">
                            {isDone ? 'Logged as completed. The week sheet below shows the strike-through.' : formatPlanLabel(workout.description, units)}
                        </p>
                    )}
                    {(todayDistance || todayPace || (zone && !isRest)) && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-3 text-sm">
                            {todayDistance && <span className="font-data font-bold text-ink tabular-nums whitespace-nowrap">{todayDistance}</span>}
                            {todayPace && (
                                <span className={clsx('font-data font-bold text-ink tabular-nums whitespace-nowrap', todayDistance && 'border-l border-rule pl-3')}>
                                    {todayPace}
                                </span>
                            )}
                            {zone && !isRest && (
                                <span className={clsx('text-xs font-bold text-ink flex items-center gap-1.5 whitespace-nowrap', (todayDistance || todayPace) && 'border-l border-rule pl-3')}>
                                    <span className="h-2 w-2 rounded-full flex-none" style={{ backgroundColor: zoneColor(zone) ?? 'var(--ink)' }} aria-hidden="true" />
                                    {zone}
                                </span>
                            )}
                        </div>
                    )}
                    <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-pencil">{todaySub}</p>
                </div>

                {daysToRace >= 0 && (
                    <div className="flex md:flex-col gap-2 md:self-center shrink-0">
                        {canLog && (
                            <button
                                type="button"
                                onClick={() => setWorkoutStatus(ctx.weekIndex, ctx.dayIndex, isDone ? 'none' : 'completed')}
                                aria-pressed={isDone}
                                aria-label={isDone ? 'Undo today’s completion' : `Mark today's workout (${todayLabel}) done`}
                                className={clsx(
                                    'px-4 py-2.5 text-sm font-bold min-h-[44px] border transition-colors whitespace-nowrap',
                                    isDone ? 'bg-ink text-paper border-ink' : 'bg-ink text-paper border-ink hover:bg-ink/90',
                                )}
                            >
                                {isDone ? '✓ Done today' : 'Mark today done'}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={jumpToWeek}
                            className="px-4 py-2.5 text-sm font-bold min-h-[44px] border border-ink hover:bg-ink/[0.03] transition-colors whitespace-nowrap"
                        >
                            {ctx.weekIndex >= 0 ? 'Open this week ↓' : 'See week 01 ↓'}
                        </button>
                    </div>
                )}
            </div>
            <div className="pace-perf h-3 border-t border-rule bg-paper" aria-hidden="true" />
            {paces && (
                <div className="px-4 sm:px-8 py-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-pencil border-t border-rule print:hidden" aria-label="Key training paces">
                    {STRIP_ZONES.map(({ key, short }) => {
                        const label = paceLabel(paces, key, units);
                        return label ? (
                            <span key={key}>{short} <span className="font-data font-bold text-ink tabular-nums">{label}</span></span>
                        ) : null;
                    })}
                </div>
            )}
            <div className="px-4 sm:px-8 py-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 print:hidden">
                <p className="flex flex-wrap items-center gap-x-3 text-xs text-pencil">
                    <span>{schedule.weeks.length} weeks</span>
                    {peakVolume !== undefined && peakVolume > 0 && (
                        <span className="border-l border-rule pl-3">peak {peakVolume} {units}</span>
                    )}
                    <span className="border-l border-rule pl-3">{planType}</span>
                </p>
                {children}
            </div>
        </section>
    );
};
