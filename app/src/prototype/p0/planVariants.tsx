/**
 * PROTOTYPE (throwaway) — plan-page variants for the P0 audit fixes.
 * A — Morning sheet: actions demoted, TodayBand first, CURRENT week open and
 *     every other week collapsed, pace/volume reference AFTER the schedule.
 * B — Rail + tabs: sticky week rail on the left; Schedule/Volume/Paces tabs.
 * C — Countdown bib: giant days-to-race header, today line, reference, weeks.
 * All read the real schedule/paces passed from PlanViewer (read-only here
 * except the existing WeekCard logging controls, which stay as baseline).
 */
import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import clsx from 'clsx';
import type { RenderedPlan } from '../../types';
import type { TrainingPaces, EquivalentTimes } from '../../lib/paceCalculator';
import { isQualityWorkout } from '../../lib/paceCalculator';
import { calculateWeeklyVolume } from '../../lib/calculator';
import { getTodayContext } from '../../lib/todayContext';
import { cleanPlanTitle } from '../../lib/formatters';
import { downloadCalendar } from '../../lib/calendarExport';
import { usePlanStore, type RaceInputState } from '../../store/usePlanStore';
import { TodayBand } from '../../components/TodayBand';
import { WeekCard } from '../../components/WeekCard';
import { PaceChart } from '../../components/PaceChart';
import { MileageChart } from '../../components/MileageChart';

export interface ProtoPlanProps {
    schedule: RenderedPlan;
    planName: string;
    planType: string;
    units: 'mi' | 'km';
    paces?: TrainingPaces;
    equivalents?: EquivalentTimes;
    raceInput: RaceInputState | null;
    peakVolume: number;
    actualVolumes: (number | null)[];
}

const scrollToWeek = (idx: number) => {
    const reduced =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(`week-card-${idx}`)?.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'start',
    });
};

/** Weeks list: current (or first) week open, the rest as one-line summaries. */
function ProtoWeeks({ schedule, paces, units, actualVolumes, mode }: {
    schedule: RenderedPlan;
    paces?: TrainingPaces;
    units: 'mi' | 'km';
    actualVolumes: (number | null)[];
    mode: 'collapsed' | 'all';
}) {
    const ctx = useMemo(() => getTodayContext(schedule), [schedule]);
    const firstOpen = ctx.weekIndex >= 0 ? ctx.weekIndex : 0;
    const [open, setOpen] = useState<Set<number>>(new Set([firstOpen]));
    const toggle = (idx: number) =>
        setOpen((prev) => {
            const next = new Set(prev);
            if (next.has(idx)) next.delete(idx);
            else next.add(idx);
            return next;
        });

    return (
        <div className="space-y-3">
            {schedule.weeks.map((week, idx) => {
                const isOpen = mode === 'all' || open.has(idx);
                if (isOpen) {
                    return (
                        <WeekCard
                            key={week.weekNumber}
                            week={week}
                            weekIndex={idx}
                            paces={paces}
                            actualVolume={actualVolumes[idx] ?? undefined}
                        />
                    );
                }
                const volume = calculateWeeklyVolume(week, units);
                const quality = week.workouts.filter((w) => isQualityWorkout(w.title, w.tags, w.zone)).length;
                const label =
                    week.weeksToGoal < 1 ? 'Race week'
                    : week.weeksToGoal === 1 ? 'Race week'
                    : `${week.weeksToGoal} weeks to go`;
                return (
                    <button
                        key={week.weekNumber}
                        type="button"
                        onClick={() => toggle(idx)}
                        aria-expanded={false}
                        aria-label={`Open week ${week.weekNumber}, ${format(week.weekStart, 'MMM d')} to ${format(week.weekEnd, 'MMM d')}`}
                        className="w-full bg-card border border-rule px-3 sm:px-5 py-3 flex items-center gap-3 sm:gap-4 text-left hover:border-pencil/60 transition-colors min-h-[56px]"
                    >
                        <span className="font-display font-bold text-2xl text-ink leading-none w-12 flex-none">
                            {String(week.weekNumber).padStart(2, '0')}
                        </span>
                        <span className="flex-1 min-w-0">
                            <span className="block font-data text-[11px] text-pencil truncate">
                                {format(week.weekStart, 'MMM d')} – {format(week.weekEnd, 'MMM d')} · {label}
                            </span>
                            <span className="block text-xs text-pencil truncate">
                                {quality > 0 ? `${quality} quality ${quality === 1 ? 'session' : 'sessions'}` : 'Easy week'}
                                {actualVolumes[idx] != null && actualVolumes[idx]! > 0
                                    ? ` · ${actualVolumes[idx]} logged`
                                    : ''}
                            </span>
                        </span>
                        {volume.average > 0 && (
                            <span className="flex-none font-data font-bold text-xs tabular-nums border border-rule px-2 py-1 text-ink whitespace-nowrap">
                                {volume.formatted} {units}
                            </span>
                        )}
                        <span aria-hidden="true" className="flex-none text-pencil text-xs">▸</span>
                    </button>
                );
            })}
        </div>
    );
}

function ProtoActions({ props }: { props: ProtoPlanProps }) {
    const [copied, setCopied] = useState(false);
    const setRaceDate = usePlanStore((s) => s.setRaceDate);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2500);
        } catch { /* prototype: clipboard may be unavailable */ }
    };
    const linkCls = 'text-xs font-data font-semibold text-pencil hover:text-marker underline underline-offset-4 min-h-[44px] px-1';
    return (
        <div className="flex flex-wrap items-center gap-x-1 gap-y-1 justify-end">
            <button type="button" className={linkCls} onClick={() => downloadCalendar(props.schedule, { planName: props.planName, units: props.units, paces: props.paces })}>
                Export to calendar (.ics)
            </button>
            <span aria-hidden="true" className="text-pencil/40">·</span>
            <button type="button" className={linkCls} onClick={copy} aria-live="polite">
                {copied ? 'Link copied' : 'Copy share link'}
            </button>
            <span aria-hidden="true" className="text-pencil/40">·</span>
            <button
                type="button"
                className={linkCls}
                onClick={() => { if (window.confirm('Start over? This clears the plan and its workout logs.')) setRaceDate(null); }}
            >
                Start over
            </button>
        </div>
    );
}

function ReferencePanels({ props }: { props: ProtoPlanProps }) {
    return (
        <div className="space-y-4">
            <PaceChart
                paces={props.paces}
                equivalents={props.equivalents}
                units={props.units}
                raceInput={props.raceInput}
                planType={props.planType}
            />
            <MileageChart weeks={props.schedule.weeks} units={props.units} actualVolumes={props.actualVolumes} />
        </div>
    );
}

/* ── A · Morning sheet ─────────────────────────────────────────────────── */
export const VariantAPlan = ({ props }: { props: ProtoPlanProps }) => {
    const ctx = useMemo(() => getTodayContext(props.schedule), [props.schedule]);
    const preStart = ctx.weekIndex < 0 && ctx.daysToRace > 0;
    return (
        <div className="space-y-5">
            <ProtoActions props={props} />
            <TodayBand
                schedule={props.schedule}
                raceDate={props.schedule.raceDate}
                planName={props.planName}
                planType={props.planType}
                units={props.units}
                peakVolume={props.peakVolume}
                onJump={() => scrollToWeek(ctx.weekIndex >= 0 ? ctx.weekIndex : 0)}
            />
            {preStart && (
                <p className="text-sm text-pencil border border-rule bg-card px-4 py-3">
                    Your plan starts <strong className="text-ink">{format(props.schedule.startDate, 'EEEE, MMMM d')}</strong>.
                    Week 01 is open below — everything after today stays collapsed until you need it.
                </p>
            )}
            <ProtoWeeks schedule={props.schedule} paces={props.paces} units={props.units} actualVolumes={props.actualVolumes} mode="collapsed" />
            <div>
                <h3 className="font-display font-semibold text-xl text-ink mb-3">Reference</h3>
                <p className="text-xs text-pencil mb-3">Your paces and weekly volume — here when you need them, out of the way until then.</p>
                <ReferencePanels props={props} />
            </div>
        </div>
    );
};

/* ── B · Rail + tabs ───────────────────────────────────────────────────── */
export const VariantBPlan = ({ props }: { props: ProtoPlanProps }) => {
    const ctx = useMemo(() => getTodayContext(props.schedule), [props.schedule]);
    const [tab, setTab] = useState<'schedule' | 'volume' | 'paces'>('schedule');
    const tabs = [
        { key: 'schedule', label: 'Schedule' },
        { key: 'volume', label: 'Weekly volume' },
        { key: 'paces', label: 'Training paces' },
    ] as const;

    return (
        <div className="grid gap-5 lg:grid-cols-[190px_1fr] items-start">
            <nav aria-label="Weeks" className="lg:sticky lg:top-24">
                <p className="font-data text-[11px] font-bold text-pencil mb-2">WEEKS</p>
                <div className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0 -mx-1 px-1">
                    {props.schedule.weeks.map((week, idx) => {
                        const isCurrent = idx === ctx.weekIndex;
                        return (
                            <button
                                key={week.weekNumber}
                                type="button"
                                onClick={() => { setTab('schedule'); window.setTimeout(() => scrollToWeek(idx), 30); }}
                                aria-current={isCurrent ? 'true' : undefined}
                                className={clsx(
                                    'flex-none lg:w-full flex items-center justify-between gap-2 px-2.5 py-2 min-h-[40px] border font-data text-xs transition-colors',
                                    isCurrent
                                        ? 'border-marker text-marker font-bold bg-marker/5'
                                        : 'border-rule bg-card text-pencil hover:border-pencil/60 hover:text-ink',
                                )}
                            >
                                <span>W{String(week.weekNumber).padStart(2, '0')}</span>
                                <span className="tabular-nums hidden lg:inline">
                                    {format(week.weekStart, 'MMM d')}
                                </span>
                                {isCurrent && <span aria-hidden="true">●</span>}
                            </button>
                        );
                    })}
                </div>
                <div className="hidden lg:block mt-4">
                    <ProtoActions props={props} />
                </div>
            </nav>

            <div className="min-w-0 space-y-5">
                <TodayBand
                    schedule={props.schedule}
                    raceDate={props.schedule.raceDate}
                    planName={props.planName}
                    planType={props.planType}
                    units={props.units}
                    peakVolume={props.peakVolume}
                    onJump={() => scrollToWeek(ctx.weekIndex >= 0 ? ctx.weekIndex : 0)}
                />
                <div>
                    <div className="flex flex-wrap gap-1 border-b-2 border-ink" role="tablist" aria-label="Plan views">
                        {tabs.map((t) => (
                            <button
                                key={t.key}
                                type="button"
                                role="tab"
                                aria-selected={tab === t.key}
                                onClick={() => setTab(t.key)}
                                className={clsx(
                                    'px-4 py-2.5 min-h-[44px] font-data text-xs font-bold border border-b-0 transition-colors',
                                    tab === t.key
                                        ? 'bg-ink text-paper border-ink'
                                        : 'bg-card text-pencil border-rule hover:text-ink',
                                )}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                    <div className="pt-5">
                        {tab === 'schedule' && (
                            <ProtoWeeks schedule={props.schedule} paces={props.paces} units={props.units} actualVolumes={props.actualVolumes} mode="all" />
                        )}
                        {tab === 'volume' && (
                            <MileageChart weeks={props.schedule.weeks} units={props.units} actualVolumes={props.actualVolumes} />
                        )}
                        {tab === 'paces' && (
                            <PaceChart
                                paces={props.paces}
                                equivalents={props.equivalents}
                                units={props.units}
                                raceInput={props.raceInput}
                                planType={props.planType}
                            />
                        )}
                    </div>
                </div>
                <div className="lg:hidden">
                    <ProtoActions props={props} />
                </div>
            </div>
        </div>
    );
};

/* ── C · Countdown bib ─────────────────────────────────────────────────── */
export const VariantCPlan = ({ props }: { props: ProtoPlanProps }) => {
    const ctx = useMemo(() => getTodayContext(props.schedule), [props.schedule]);
    const todayLabel = !ctx.workout
        ? (ctx.weekIndex >= 0 ? 'Rest today' : 'No workout today')
        : cleanPlanTitle(ctx.workout.title);
    const days = ctx.daysToRace;

    return (
        <div className="space-y-5">
            <section aria-label="Race countdown" className="bg-card border border-rule shadow-lg overflow-hidden">
                <div className="h-2 bg-marker" aria-hidden="true" />
                <div className="px-5 sm:px-8 py-6 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="font-data text-[11px] font-bold tracking-[0.18em] text-pencil">
                            {days < 0 ? 'RACE FINISHED' : days === 0 ? 'RACE DAY' : 'DAYS TO RACE'}
                        </p>
                        <p className="font-display font-bold leading-none tabular-nums text-ink text-7xl sm:text-8xl">
                            {days < 0 ? '—' : days}
                        </p>
                        <p className="font-data text-xs text-pencil mt-2">
                            {format(props.schedule.raceDate, 'EEEE, MMMM d, yyyy')} · {props.planName}
                        </p>
                    </div>
                    <div className="text-left sm:text-right">
                        <p className="font-data text-[11px] font-bold tracking-[0.18em] text-pencil">TODAY</p>
                        <p className="font-display font-semibold text-2xl sm:text-3xl text-ink leading-tight">{todayLabel}</p>
                        <p className="font-data text-xs text-pencil mt-1">
                            {ctx.weekIndex >= 0
                                ? `Week ${ctx.currentWeekNumber} of ${props.schedule.weeks.length} · ${ctx.elapsedPct}% of the plan done`
                                : days > 0
                                  ? `Starts ${format(props.schedule.startDate, 'EEE, MMM d')} · ${props.schedule.weeks.length} weeks`
                                  : 'Plan complete'}
                        </p>
                    </div>
                </div>
                <div className="pace-perf h-3 border-t border-rule bg-paper" aria-hidden="true" />
                <div className="px-5 sm:px-8 py-2 flex justify-end">
                    <ProtoActions props={props} />
                </div>
            </section>

            <ReferencePanels props={props} />
            <ProtoWeeks schedule={props.schedule} paces={props.paces} units={props.units} actualVolumes={props.actualVolumes} mode="collapsed" />
        </div>
    );
};
