import { useMemo, useState } from 'react';
import type { RenderedWeek, Distance } from '../types';
import { calculateWeeklyVolume } from '../lib/calculator';
import { KM_PER_MILE } from '../lib/constants';
import { getPaceZone, isQualityWorkout } from '../lib/paceCalculator';

export interface MileageChartProps {
    weeks: RenderedWeek[];
    units: 'mi' | 'km';
    /** Logged mileage per week (null = week hasn't started, planned-only). */
    actualVolumes?: (number | null)[];
}

const getWorkoutDist = (dist?: Distance, units: 'mi' | 'km' = 'mi'): number => {
    if (!dist) return 0;
    const raw = typeof dist === 'number' ? dist : (dist[0] + dist[1]) / 2;
    return units === 'km' ? Math.round(raw * KM_PER_MILE * 10) / 10 : Math.round(raw);
};

export const MileageChart = ({ weeks, units, actualVolumes }: MileageChartProps) => {
    const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

    const chartData = useMemo(() => {
        const today = new Date();
        return weeks.map((week, idx) => {
            const displayTotal = calculateWeeklyVolume(week, units);
            const isCurrentWeek = today >= new Date(week.weekStart) && today < new Date(week.weekEnd.getTime() + 24 * 60 * 60 * 1000);

            let maxWorkout = 0;
            let longRunMax = 0;
            let quality = 0;

            week.workouts.forEach((w) => {
                const d = getWorkoutDist(w.distance, units);
                const zone = getPaceZone(w.title || '', w.tags, w.zone);

                if (d > maxWorkout) {
                    maxWorkout = d;
                }

                // Explicit zone wins: the long-run segment is the longest
                // workout carrying the Long Run zone, so a med-long never
                // masquerades as the week's long run via raw max alone.
                if (zone === 'Long Run' && d > longRunMax) {
                    longRunMax = d;
                }

                // Shared definition with WeekCard's quality-session count —
                // see isQualityWorkout (zone precedence, heuristic fallback).
                if (isQualityWorkout(w.title || '', w.tags, w.zone)) {
                    quality += d;
                }
            });

            // Make sure segments fit within total volume cleanly.
            // Prefer the explicit Long Run max; fall back to the longest
            // workout only when no workout carries the Long Run zone.
            const total = displayTotal.average;
            const longRun = Math.min(total, longRunMax > 0 ? longRunMax : maxWorkout);
            const qual = Math.min(total - longRun, quality);
            const easy = Math.max(0, total - longRun - qual);

            return {
                weekIndex: idx,
                weekNumber: week.weekNumber,
                weeksToGoal: week.weeksToGoal,
                volume: total,
                longRun,
                quality: qual,
                easy,
                isCurrentWeek,
                actual: actualVolumes?.[idx] ?? null,
            };
        });
    }, [weeks, units, actualVolumes]);

    const maxVolume = useMemo(() => {
        const max = Math.max(...chartData.map(d => d.volume), 0);
        return max === 0 ? 1 : max;
    }, [chartData]);

    const peakWeekIndex = useMemo(() => {
        let max = 0;
        let peakIdx = -1;
        chartData.forEach((d, idx) => {
            if (d.volume > max) {
                max = d.volume;
                peakIdx = idx;
            }
        });
        return peakIdx;
    }, [chartData]);

    const currentIndex = chartData.findIndex(d => d.isCurrentWeek);

    // Past weeks collapse behind a disclosure so the page stays scannable
    // mid-season; future weeks always stay visible for planning ahead.
    // No current week (plan entirely past/future) = nothing collapses.
    // The peak week is never collapsed — it is the chart's reference point,
    // and hiding it inside "Earlier weeks" would hide the point of the chart.
    const splitAt = currentIndex > 0 ? Math.max(0, currentIndex - 2) : 0;
    const isCollapsed = (idx: number) => idx < splitAt && idx !== peakWeekIndex;
    const pastWeeks = chartData.filter((_, idx) => isCollapsed(idx));
    const visibleWeeks = chartData.filter((_, idx) => !isCollapsed(idx));

    const jumpToWeek = (weekIdx: number) => {
        const reduced = typeof window !== 'undefined'
            && typeof window.matchMedia === 'function'
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        document.getElementById(`week-card-${weekIdx}`)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    };

    const renderRow = (data: (typeof chartData)[number]) => {
        const index = data.weekIndex;
        const open = expandedIndex === index;
        const prev = index > 0 ? chartData[index - 1]?.volume : undefined;
        const delta = prev != null ? Math.round(data.volume - prev) : 0;
        const isTaper = prev != null && data.volume < prev * 0.85 && index > peakWeekIndex;
        const isPeak = index === peakWeekIndex;
        const isRaceWeek = data.weeksToGoal === 1;
        const deltaLabel = index === 0
            ? 'first week'
            : `${delta > 0 ? '+' : ''}${delta} vs prev`;
        const flags = [
            ...(isTaper ? ['taper'] : []),
            ...(isRaceWeek && index !== 0 ? ['race week'] : []),
        ];

        return (
            <div key={data.weekNumber}>
                <button
                    onClick={() => setExpandedIndex(open ? null : index)}
                    aria-expanded={open}
                    aria-label={`Week ${data.weekNumber}: ${Math.round(data.volume)} ${units}${data.actual != null ? `, logged ${data.actual} ${units}` : ''}. ${open ? 'Collapse details.' : 'Show details.'}`}
                    className="w-full min-h-[56px] flex items-center gap-3 py-2 text-left rounded-none"
                >
                    <span className={`font-data text-xs w-10 flex-none ${data.isCurrentWeek ? 'text-marker font-bold' : 'text-pencil'}`}>
                        W{data.weekNumber}
                    </span>
                    <span className="flex-1 min-w-0">
                        <span className="block h-3 bg-paper border border-rule overflow-hidden" aria-hidden="true">
                            <span className="flex h-full" style={{ width: `${Math.max(4, (data.volume / maxVolume) * 100)}%` }}>
                                <span className="bg-pencil/30" style={{ width: `${data.volume ? (data.easy / data.volume) * 100 : 0}%`, borderRight: '1px solid rgb(var(--paper))' }} />
                                <span className="bg-ink/80" style={{ width: `${data.volume ? (data.longRun / data.volume) * 100 : 0}%`, borderRight: '1px solid rgb(var(--paper))' }} />
                                {/* Quality is hatched ink, not marker red (coach's-marginalia system):
                                    red stays reserved for annotations like the peak scribble. */}
                                <span style={{ width: `${data.volume ? (data.quality / data.volume) * 100 : 0}%`, background: 'repeating-linear-gradient(45deg, rgb(var(--ink)) 0 3px, transparent 3px 6px)' }} />
                            </span>
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-pencil">
                            {data.isCurrentWeek && (
                                <>
                                    <span className="font-bold text-marker">This week</span>
                                    <span aria-hidden="true" className="h-3 border-l border-rule" />
                                </>
                            )}
                            <span>Long run <span className="font-data font-semibold tabular-nums text-ink">{Math.round(data.longRun)}</span></span>
                            <span className="border-l border-rule pl-2">Quality <span className="font-data font-semibold tabular-nums text-ink">{Math.round(data.quality)}</span></span>
                            {data.actual != null && data.actual > 0 && (
                                <span className="border-l border-rule pl-2 font-bold text-ink" data-logged-marker={`W${data.weekNumber}`}>{data.actual} logged</span>
                            )}
                            {isPeak && (
                                <span className="border-l border-rule pl-2 italic font-bold text-marker whitespace-nowrap">← peak!</span>
                            )}
                            {flags.length > 0 && (
                                <span className="border-l border-rule pl-2 font-semibold text-ink whitespace-nowrap">{flags.join(', ')}</span>
                            )}
                        </span>
                    </span>
                    <span className="flex-none text-right w-[88px] sm:w-[108px]">
                        <span className="font-data font-bold text-base text-ink whitespace-nowrap tabular-nums">
                            {Math.round(data.volume)}<span className="text-xs text-pencil font-normal"> {units}</span>
                        </span>
                        <span className="block font-data text-xs leading-tight font-bold text-pencil whitespace-nowrap tabular-nums">
                            {deltaLabel}
                        </span>
                    </span>
                </button>
                {open && (
                    <div className="pb-3 pl-[52px] pr-1 flex items-center gap-3">
                        <p className="text-xs text-pencil flex-1 max-w-[68ch] flex flex-wrap items-center gap-x-2">
                            <span>Long run <span className="font-data font-semibold tabular-nums text-ink">{Math.round(data.longRun)} {units}</span></span>
                            <span className="border-l border-rule pl-2">Quality workouts <span className="font-data font-semibold tabular-nums text-ink">{Math.round(data.quality)} {units}</span></span>
                            {data.actual != null && (
                                <span className="border-l border-rule pl-2">Logged <span className="font-data font-semibold tabular-nums text-ink">{data.actual} {units}</span></span>
                            )}
                        </p>
                        <button
                            onClick={() => jumpToWeek(index)}
                            className="px-3 py-2 bg-ink text-paper text-xs font-bold min-h-[44px]"
                        >
                            Open week
                        </button>
                    </div>
                )}
            </div>
        );
    };

    return (
        <section
            aria-label="Weekly Volume Progression"
            className="w-full bg-card border border-rule p-4 sm:p-6 mb-2 transition-colors shadow-sm"
        >
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 mb-4 border-b border-rule pb-4">
                <div>
                    <h3 className="font-display font-semibold text-xl text-ink">
                        Weekly volume
                    </h3>
                    <p className="text-xs text-pencil mt-0.5">
                        Select a row for details, then open that week. Bars scale to the peak week ({Math.round(maxVolume)} {units}).
                    </p>
                </div>

                {/* Legend in bar order (left→right): aerobic, long run, quality */}
                <div className="flex items-center gap-3 flex-wrap text-xs text-pencil">
                    <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-none bg-pencil/40" aria-hidden="true" />
                        <span>Aerobic</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-none bg-ink" aria-hidden="true" />
                        <span>Long run</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-none border border-rule" style={{ background: 'repeating-linear-gradient(45deg, rgb(var(--ink)) 0 2px, transparent 2px 4px)' }} aria-hidden="true" />
                        <span>Quality</span>
                    </span>
                </div>
            </div>

            {pastWeeks.length > 0 && (
                <details className="border-b border-rule mb-1">
                    <summary className="text-xs font-semibold text-pencil cursor-pointer min-h-[44px] flex items-center">
                        Earlier weeks (W{pastWeeks[0]?.weekNumber}–W{pastWeeks[pastWeeks.length - 1]?.weekNumber})
                    </summary>
                    <div className="divide-y divide-rule">
                        {pastWeeks.map(renderRow)}
                    </div>
                </details>
            )}

            <div className="divide-y divide-rule border-rule">
                {visibleWeeks.map(renderRow)}
            </div>
        </section>
    );
};
