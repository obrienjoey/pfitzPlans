import type { ReactNode } from 'react';
import { format } from 'date-fns';
import type { RenderedPlan } from '../types';
import { cleanPlanTitle } from '../lib/formatters';
import { getTodayContext } from '../lib/todayContext';

interface RaceBibHeaderProps {
    schedule: RenderedPlan;
    planName: string;
    planType: string;
    units: 'mi' | 'km';
    peakVolume?: number;
    /** Quiet plan actions (export/share/start over) rendered in the bib footer. */
    children?: ReactNode;
}

/**
 * RaceBibHeader — the plan page's top (P0 fold-in, prototype variant C):
 * a countdown bib. Giant days-to-race numeral, today's workout, and the plan
 * meta line, with the perforated tear-off edge. Replaces the old TodayBand
 * as the first thing a returning runner sees; the week sheets follow.
 */
export const RaceBibHeader = ({
    schedule,
    planName,
    planType,
    units,
    peakVolume,
    children,
}: RaceBibHeaderProps) => {
    const ctx = getTodayContext(schedule);
    const { daysToRace } = ctx;

    const eyebrow = daysToRace < 0 ? 'Race finished' : daysToRace === 0 ? 'Race day' : 'Days to race';
    const todayLabel = !ctx.workout
        ? ctx.weekIndex >= 0
            ? 'Rest today'
            : 'No workout today'
        : cleanPlanTitle(ctx.workout.title);
    const todaySub = daysToRace < 0 ? (
        <>Plan complete — nice work getting to the start line.</>
    ) : ctx.weekIndex >= 0 ? (
        <>
            <span>Week {ctx.currentWeekNumber} of {schedule.weeks.length}</span>
            <span className="ml-2 border-l border-rule pl-2">{ctx.elapsedPct}% of the plan done</span>
        </>
    ) : (
        <>
            <span>Starts {format(schedule.startDate, 'EEE, MMM d')}</span>
            <span className="ml-2 border-l border-rule pl-2">{schedule.weeks.length} weeks</span>
        </>
    );

    return (
        <section aria-label="Race countdown" className="bg-card border border-rule shadow-sm overflow-hidden">
            <div className="h-1.5 bg-marker" aria-hidden="true" />
            <div className="px-4 sm:px-8 py-5 sm:py-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
                <div className="min-w-0">
                    <p className="text-xs font-bold text-pencil">{eyebrow}</p>
                    <p className="font-display font-bold leading-none tabular-nums text-ink text-7xl sm:text-8xl" aria-label={`${daysToRace < 0 ? 'Race finished' : `${daysToRace} days to race`}`}>
                        <span aria-hidden="true">{daysToRace < 0 ? '—' : daysToRace}</span>
                    </p>
                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-pencil">
                        <span className="font-data tabular-nums">{format(schedule.raceDate, 'EEEE, MMMM d, yyyy')}</span>
                        <span className="border-l border-rule pl-3" data-testid="today-plan-name">{planName}</span>
                    </p>
                </div>
                <div className="text-left sm:text-right min-w-0">
                    <p className="text-xs font-bold text-pencil">Today</p>
                    <p className="font-display font-semibold text-2xl sm:text-3xl text-ink leading-tight">{todayLabel}</p>
                    <p className="text-xs text-pencil mt-1">{todaySub}</p>
                </div>
            </div>
            <div className="pace-perf h-3 border-t border-rule bg-paper" aria-hidden="true" />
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
