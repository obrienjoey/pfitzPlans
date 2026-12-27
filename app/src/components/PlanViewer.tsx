import { useEffect, useState, useMemo } from 'react';
import { usePlanStore } from '../store/usePlanStore';
import { fetchPlan } from '../lib/parser';
import { calculateSchedule, calculateWeeklyVolume } from '../lib/calculator';
import { scheduleMatchesValid } from '../lib/scheduleGuard';
import { format } from 'date-fns';
import type { Plan, RenderedWeek } from '../types';
import { calculateTrainingPaces, isQualityWorkout, parseTimeString } from '../lib/paceCalculator';
import { completedVolumeForWeek } from '../lib/actualLog';
import { WeekCard } from './WeekCard';
import { PaceChart } from './PaceChart';
import { MileageChart } from './MileageChart';
import {
    DndContext,
    DragOverlay,
    useSensor,
    useSensors,
    MouseSensor,
    TouchSensor,
    KeyboardSensor,
    closestCenter,
    type DragEndEvent,
    type DragStartEvent,
    type DragOverEvent
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { DayCard } from './DayCard';
import { RaceBibHeader } from './RaceBibHeader';
import { downloadCalendar } from '../lib/calendarExport';

/**
 * Collapsed week (P0 fold-in, variant C): one ruled line naming the week, its
 * dates/countdown, quality count and volume. The current week starts open;
 * opening a summary swaps in the full WeekCard sheet (and its drag targets).
 * Carries the week-card anchor id so jumps land here when collapsed.
 */
const WeekSummaryRow = ({ week, weekIndex, units, actualVolume, onOpen }: {
    week: RenderedWeek;
    weekIndex: number;
    units: 'mi' | 'km';
    actualVolume?: number | null;
    onOpen: () => void;
}) => {
    const volume = calculateWeeklyVolume(week, units);
    const qualityCount = week.workouts.filter((w) => isQualityWorkout(w.title, w.tags, w.zone)).length;
    const label =
        week.weeksToGoal < 1
            ? 'Recovery week'
            : week.weeksToGoal === 1
                ? 'Race week'
                : `${week.weeksToGoal} weeks to go`;
    return (
        <button
            type="button"
            id={`week-card-${weekIndex}`}
            onClick={onOpen}
            aria-expanded={false}
            aria-label={`Open week ${week.weekNumber}, ${format(week.weekStart, 'MMM d')} to ${format(week.weekEnd, 'MMM d')}, ${label}`}
            className="w-full scroll-mt-24 bg-card border border-rule px-3 sm:px-5 py-3 flex items-center gap-3 sm:gap-4 text-left hover:border-pencil/60 transition-colors min-h-[56px]"
        >
            <span className="font-display font-bold text-2xl text-ink leading-none w-12 flex-none">
                {String(week.weekNumber).padStart(2, '0')}
            </span>
            <span className="flex-1 min-w-0">
                <span className="flex flex-wrap items-center gap-x-2 text-xs text-pencil">
                    <span className="font-data tabular-nums">{format(week.weekStart, 'MMM d')} – {format(week.weekEnd, 'MMM d')}</span>
                    <span className="border-l border-rule pl-2">{label}</span>
                </span>
                <span className="block text-xs text-pencil truncate">
                    {qualityCount > 0
                        ? `${qualityCount} quality ${qualityCount === 1 ? 'session' : 'sessions'}`
                        : 'Easy week'}
                    {actualVolume != null && actualVolume > 0 ? <span className="ml-2 border-l border-rule pl-2">{actualVolume} logged</span> : ''}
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
};

const parseWorkoutId = (id: string) => {
    const parts = id.split('-');
    return { week: parseInt(parts[1], 10), day: parseInt(parts[3], 10) };
};

export const PlanViewer = () => {

    const { selectedPlanId, raceDate, currentSchedule, setSchedule, moveWorkout, raceInput, units, availablePlans, workoutLogs, setRaceDate } = usePlanStore();
    const [plan, setPlan] = useState<Plan | null>(null);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [overId, setOverId] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [confirmingReset, setConfirmingReset] = useState(false);
    const [linkCopied, setLinkCopied] = useState(false);
    const [currentWeekVisible, setCurrentWeekVisible] = useState(false);
    // Collapsed weeks (P0 fold-in): null = default (current week open, or week
    // 01 before the plan starts); a Set once the runner toggles any week.
    const [openWeeks, setOpenWeeks] = useState<Set<number> | null>(null);

    const planInfo = useMemo(() => {
        return availablePlans.find(p => p.id === selectedPlanId);
    }, [availablePlans, selectedPlanId]);

    // Derived valid schedule: returns currentSchedule iff its fingerprint matches
    // selectedPlanId and raceDate by value. Immediately null when config changes,
    // preventing any 1-frame render flash of a mismatched schedule.
    const validSchedule = useMemo(() => {
        return scheduleMatchesValid(currentSchedule, selectedPlanId, raceDate) ? currentSchedule : null;
    }, [currentSchedule, selectedPlanId, raceDate]);

    // Sensors for better UX (especially avoiding conflict with scrolling)
    const sensors = useSensors(
        useSensor(MouseSensor, {
            // Require movement of 10px before drag starts to prevent accidental clicks
            activationConstraint: { distance: 10 }
        }),
        useSensor(TouchSensor, {
            // Snappier 200ms hold on mobile touch with 6px tolerance
            activationConstraint: { delay: 200, tolerance: 6 }
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates
        })
    );

    useEffect(() => {
        const load = async () => {
            const planInfo = availablePlans.find(p => p.id === selectedPlanId);
            if (!planInfo) return;

            // Do NOT clear the schedule here. Unconditionally setting it to null on load
            // is what once discarded a reordered schedule on every page refresh (issue #14).
            // The persisted schedule is trusted (or regenerated) by the guarded effect below.
            setLoading(true);
            setError(null);
            try {
                const data = await fetchPlan(planInfo.path);
                setPlan(data);
            } catch (err) {
                console.error(err);
                setError('Failed to load training plan');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [selectedPlanId, availablePlans]);

    const data = useMemo(() => {
        if (!raceInput || !plan) return null;
        const totalSeconds = parseTimeString(raceInput.time);
        if (!totalSeconds) return null;

        return calculateTrainingPaces({ distance: raceInput.distance, timeSeconds: totalSeconds }, plan.type);
    }, [raceInput, plan]);

    const paces = data?.paces;
    const equivalents = data?.equivalents;

    // Calculate canonical schedule when inputs change — but only when the currently stored
    // schedule is NOT valid for reuse. Guard-based TRUST (issue #14): a persisted schedule
    // whose fingerprint matches the current configuration (same plan, same race date) is kept
    // as-is, preserving any reordered workouts across reloads. A mismatch or absence is a
    // deliberate fresh start: regenerate canonical (which resets reorders).
    useEffect(() => {
        if (plan && raceDate) {
            if (validSchedule) {
                return;
            }
            const canonical = calculateSchedule(plan, raceDate);
            setSchedule(canonical);
        }
    }, [plan, raceDate, validSchedule, setSchedule]);

    const currentWeekIndex = useMemo(() => {
        if (!validSchedule) return -1;
        const today = new Date();
        return validSchedule.weeks.findIndex(week => {
            const start = new Date(week.weekStart);
            // weekEnd is midnight at the start of the 7th day; the last day of
            // the week is still "current", so include it through its full end.
            const end = new Date(week.weekEnd.getTime() + 24 * 60 * 60 * 1000);
            return today >= start && today < end;
        });
    }, [validSchedule]);

    // Reset collapsed-week state whenever the plan/race pairing changes, so a
    // new schedule re-opens on its current week instead of stale toggles.
    const scheduleKey = `${selectedPlanId}-${raceDate ? raceDate.toISOString() : ''}`;
    useEffect(() => {
        setOpenWeeks(null);
    }, [scheduleKey]);

    const effectiveOpenWeeks = openWeeks ?? new Set([currentWeekIndex >= 0 ? currentWeekIndex : 0]);
    const allWeeksOpen = validSchedule != null && validSchedule.weeks.length > 0 && effectiveOpenWeeks.size >= validSchedule.weeks.length;
    const toggleAllWeeks = () => {
        if (!validSchedule) return;
        if (allWeeksOpen) {
            setOpenWeeks(new Set([currentWeekIndex >= 0 ? currentWeekIndex : 0]));
        } else {
            setOpenWeeks(new Set(validSchedule.weeks.map((_, i) => i)));
        }
    };
    const toggleWeek = (idx: number) => {
        setOpenWeeks((prev) => {
            const next = new Set(prev ?? effectiveOpenWeeks);
            if (next.has(idx)) next.delete(idx);
            else next.add(idx);
            return next;
        });
    };

    // The "Current week" FAB only earns its overlay when that week is off-screen;
    // hide it while the week is visible so it never covers row controls.
    useEffect(() => {
        if (currentWeekIndex < 0) {
            setCurrentWeekVisible(false);
            return;
        }
        const el = document.getElementById(`week-card-${currentWeekIndex}`);
        if (!el || typeof IntersectionObserver === 'undefined') {
            setCurrentWeekVisible(false);
            return;
        }
        const observer = new IntersectionObserver(
            ([entry]) => setCurrentWeekVisible(entry.isIntersecting),
            { rootMargin: '-80px 0px 0px 0px' },
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [currentWeekIndex, validSchedule]);

    // Logged mileage per week from the completion toggles. Future weeks are
    // null (nothing to log yet) so charts/cards render planned-only.
    const actualVolumes = useMemo(() => {
        if (!validSchedule) return [];
        const today = new Date();
        return validSchedule.weeks.map((week, idx) =>
            new Date(week.weekStart) <= today
                ? completedVolumeForWeek(week, idx, selectedPlanId, workoutLogs, units)
                : null
        );
    }, [validSchedule, selectedPlanId, workoutLogs, units]);

    const handleDragStart = (event: DragStartEvent) => {
        setActiveId(event.active.id as string);
    };

    const handleDragOver = (event: DragOverEvent) => {
        setOverId(event.over?.id as string || null);
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        setActiveId(null);
        setOverId(null);

        if (!over) return;
        if (active.id === over.id) return;

        // IDs are formatted as: "week-{w}-day-{d}"
        const src = parseWorkoutId(active.id as string);
        const dest = parseWorkoutId(over.id as string);

        moveWorkout(src.week, src.day, dest.week, dest.day);
    };

    // Find the active workout data for the DragOverlay
    const activeWorkout = activeId && validSchedule ? (() => {
        const { week, day } = parseWorkoutId(activeId);
        return validSchedule.weeks[week]?.workouts[day];
    })() : null;

    if (loading) return (
        <div className="flex items-center justify-center py-20" role="status" aria-label="Loading training plan">
            <div className="w-8 h-8 border-4 border-pencil/30 border-t-marker rounded-full animate-spin"></div>
        </div>
    );

    if (error) return (
        <div className="p-6 bg-marker/5 border border-marker/30 text-ink rounded-none text-center font-data text-sm space-y-4">
            <p>Couldn&apos;t load this plan. Check your connection, then try again.</p>
            <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2.5 min-h-[44px] bg-marker hover:bg-marker/90 text-paper font-data font-bold text-sm rounded-none transition-colors"
            >
                Reload page
            </button>
        </div>
    );

    if (!validSchedule) return null;

    const planName = plan?.name || planInfo?.name || validSchedule.originalPlan?.name || 'Training plan';
    const weekVolumes = validSchedule.weeks.map(w => calculateWeeklyVolume(w, units).average);
    const peakVolume = Math.round(Math.max(...weekVolumes, 0));

    const jumpToToday = () => {
        if (currentWeekIndex >= 0) {
            document.getElementById(`week-card-${currentWeekIndex}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    const handleExportCalendar = () => {
        downloadCalendar(validSchedule, { planName, units, paces });
    };

    const handleCopyShareLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setLinkCopied(true);
            window.setTimeout(() => setLinkCopied(false), 2500);
        } catch {
            setLinkCopied(false);
        }
    };

    const handleStartOver = () => {
        // Clearing the race date returns to the landing calibration; the store
        // clears workout logs when the date changes, so this is a clean restart.
        setRaceDate(null);
        setConfirmingReset(false);
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
        >
            <div className="space-y-5 animate-in">
                {/* Print-only running head: a paper plan sheet names its plan,
                    race, units and print date (typography/print cleanup). */}
                <div className="hidden print:block border-b-2 border-ink pb-3">
                    <p className="font-display font-bold text-xl text-ink">{planName}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-pencil">
                        <span>Race day <span className="font-data tabular-nums text-ink">{format(validSchedule.raceDate, 'EEEE, MMMM d, yyyy')}</span></span>
                        <span className="border-l border-rule pl-3">{validSchedule.weeks.length} weeks</span>
                        <span className="border-l border-rule pl-3">Peak <span className="font-data tabular-nums text-ink">{peakVolume} {units}</span></span>
                        <span className="border-l border-rule pl-3">Printed <span className="font-data tabular-nums text-ink">{format(new Date(), 'MMMM d, yyyy')}</span></span>
                    </p>
                </div>

                {/* Countdown bib first (P0 fold-in, variant C): days to race and
                    today's workout lead; plan actions are quiet links in its
                    footer instead of a competing button row. */}
                <RaceBibHeader
                    schedule={validSchedule}
                    planName={planName}
                    planType={plan?.type || planInfo?.type || 'Marathon'}
                    units={units}
                    peakVolume={peakVolume}
                    paces={paces}
                >
                    <div className="flex flex-wrap items-center gap-x-1">
                        {confirmingReset ? (
                            <>
                                <span className="text-xs text-pencil mr-1">Clear this plan and its workout logs?</span>
                                <button type="button" onClick={handleStartOver} className="px-2.5 py-1.5 min-h-[36px] bg-marker hover:bg-marker/90 text-paper text-xs font-bold rounded-none transition-colors">
                                    Yes, start over
                                </button>
                                <button type="button" onClick={() => setConfirmingReset(false)} className="px-2.5 py-1.5 min-h-[36px] text-pencil hover:text-ink text-xs font-bold">
                                    Cancel
                                </button>
                            </>
                        ) : (
                            <>
                                <button type="button" onClick={handleExportCalendar} className="text-xs font-semibold text-pencil hover:text-marker underline underline-offset-4 min-h-[36px] px-1">
                                    Export to calendar (.ics)
                                </button>
                                <button type="button" onClick={handleCopyShareLink} aria-live="polite" className="text-xs font-semibold text-pencil hover:text-marker underline underline-offset-4 min-h-[36px] px-1">
                                    {linkCopied ? 'Link copied' : 'Copy share link'}
                                </button>
                                <button type="button" onClick={() => setConfirmingReset(true)} className="text-xs font-semibold text-pencil hover:text-marker underline underline-offset-4 min-h-[36px] px-1">
                                    Start over
                                </button>
                            </>
                        )}
                    </div>
                </RaceBibHeader>

                {/* Current week open, the rest collapsed to one-line summaries.
                    The weeks now follow the bib immediately (variant A fold-in):
                    today and this week are the content; pace/volume reference
                    sits below them, collapsed to a pace strip in the bib. */}
                {validSchedule.weeks.length > 1 && (
                    <div className="flex items-center justify-between gap-2 print:hidden">
                        <h2 className="font-display font-semibold text-xl text-ink">
                            Training schedule
                        </h2>
                        <button
                            type="button"
                            onClick={toggleAllWeeks}
                            className="text-xs font-semibold text-pencil hover:text-ink underline underline-offset-4 min-h-[36px] px-1 transition-colors"
                        >
                            {allWeeksOpen ? 'Collapse other weeks' : 'Expand all weeks'}
                        </button>
                    </div>
                )}
                <div className="space-y-3">
                    {validSchedule.weeks.map((week, idx) =>
                        effectiveOpenWeeks.has(idx) ? (
                            <WeekCard
                                key={week.weeksToGoal}
                                week={week}
                                weekIndex={idx}
                                paces={paces || undefined}
                                activeId={activeId || undefined}
                                overId={overId || undefined}
                                actualVolume={actualVolumes[idx] ?? undefined}
                            />
                        ) : (
                            <WeekSummaryRow
                                key={week.weeksToGoal}
                                week={week}
                                weekIndex={idx}
                                units={units}
                                actualVolume={actualVolumes[idx]}
                                onOpen={() => toggleWeek(idx)}
                            />
                        ),
                    )}
                </div>

                {/* Reference material below the weeks: volume progression,
                    then the full pace ladder (collapsed — the bib carries a
                    compact pace strip for the common glance). */}
                <MileageChart weeks={validSchedule.weeks} units={units} actualVolumes={actualVolumes} />

                <PaceChart
                    paces={paces || undefined}
                    equivalents={equivalents || undefined}
                    units={units}
                    raceInput={raceInput}
                    planType={plan?.type || 'Marathon'}
                    defaultOpen={false}
                />
            </div>

            <DragOverlay>
                {activeWorkout ? (
                    <div
                        className="cursor-grabbing scale-[1.01] shadow-2xl border-2 border-ink bg-card transition-transform duration-150"
                        style={{ width: 'min(90vw, 56rem)' }}
                    >
                        <div className="relative">
                            <span className="absolute -top-3 left-4 z-20 px-2.5 py-0.5 bg-ink text-paper text-xs font-bold shadow" aria-hidden="true">
                                Reordering
                            </span>
                            <DayCard
                                workout={activeWorkout}
                                date={activeWorkout.date}
                                isRaceDay={false}
                                units={units}
                                paces={paces || undefined}
                            />
                        </div>
                    </div>
                ) : null}
            </DragOverlay>

            {currentWeekIndex !== -1 && !currentWeekVisible && (
                <button
                    onClick={jumpToToday}
                    className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 sm:bottom-6 sm:right-6 z-40 flex items-center gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3 bg-ink hover:bg-ink/90 active:bg-ink/80 text-paper font-data font-bold text-xs sm:text-sm rounded-none shadow-lg transition-colors print:hidden"
                    aria-label="Jump to current week"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
                        <path fillRule="evenodd" d="M6.75 2.25A.75.75 0 017.5 3v1.5h9V3A.75.75 0 0118 3v1.5h.75a3 3 0 013 3v11.25a3 3 0 01-3 3H5.25a3 3 0 01-3-3V7.5a3 3 0 013-3H6V3a.75.75 0 01.75-.75zm-3.75 8.25v9a1.5 1.5 0 001.5 1.5h15a1.5 1.5 0 001.5-1.5v-9h-18z" clipRule="evenodd" />
                    </svg>
                    <span>Current week</span>
                </button>
            )}
        </DndContext>
    );
};
