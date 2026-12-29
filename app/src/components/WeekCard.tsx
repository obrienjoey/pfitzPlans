import { format } from 'date-fns';
import type { RenderedWeek } from '../types';
import { DayCard } from './DayCard';
import { usePlanStore } from '../store/usePlanStore';
import type { TrainingPaces } from '../lib/paceCalculator';
import { calculateWeeklyVolume } from '../lib/calculator';
import { isQualityWorkout } from '../lib/paceCalculator';

/**
 * A week as a coach's session sheet: giant week numeral, the date range and
 * countdown label, the week's volume, then one ruled line per day.
 */
export const WeekCard = ({
    week,
    weekIndex,
    paces,
    activeId,
    overId,
    actualVolume
}: {
    week: RenderedWeek,
    weekIndex: number,
    paces?: TrainingPaces,
    activeId?: string,
    overId?: string,
    /** Logged mileage from the completion toggles (undefined = week hasn't started). */
    actualVolume?: number | null
}) => {
    const { units } = usePlanStore();
    const today = new Date();
    // weekEnd is midnight at the start of the 7th day; include the full last day
    // so the week's final day still counts as "current" (matches todayContext).
    const isCurrentWeek = today >= new Date(week.weekStart) && today < new Date(week.weekEnd.getTime() + 24 * 60 * 60 * 1000);

    const displayTotal = calculateWeeklyVolume(week, units);
    // Quality sessions are what a runner scans a week sheet for — surface the
    // count in the header so it does not require reading all seven rows.
    const qualityCount = week.workouts.filter((w) => isQualityWorkout(w.title, w.tags, w.zone)).length;
    const label =
        week.weeksToGoal < 1
            ? 'Recovery week'
            : week.weeksToGoal === 1
                ? 'Race week'
                : `${week.weeksToGoal} weeks to go`;

    return (
        <section
            id={`week-card-${weekIndex}`}
            className="scroll-mt-24 bg-card border border-rule print:break-inside-avoid"
            style={isCurrentWeek ? { boxShadow: '0 0 0 1.5px rgb(var(--ink))' } : undefined}
        >
            {/* Sheet header — single-DOM CSS grid: week numeral spans both rows on
                the left, dates + volume stamp sit on row 1, and secondary metadata
                spans full width right of the numeral on mobile so nothing cramps. */}
            <div
                className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 sm:gap-x-4 gap-y-1 px-3 sm:px-5 py-2.5 border-b border-rule"
                style={isCurrentWeek ? { background: 'rgb(var(--ink) / 0.04)' } : undefined}
            >
                <div className="row-span-2 font-display font-bold text-ink text-3xl sm:text-4xl leading-none w-10 sm:w-16">
                    {String(week.weekNumber).padStart(2, '0')}
                </div>
                <div className="min-w-0 font-data text-xs text-pencil flex flex-wrap items-center gap-x-2">
                    <span className="whitespace-nowrap">{format(week.weekStart, 'MMM d')} – {format(week.weekEnd, 'MMM d')}</span>
                    {isCurrentWeek && <span className="border-l border-ink/40 pl-2 font-sans text-ink font-bold whitespace-nowrap">This week</span>}
                </div>
                {displayTotal.average > 0 && (
                    <span
                        className="sm:row-span-2 justify-self-end -rotate-2 border border-ink px-2 py-1 font-data font-bold text-xs tabular-nums whitespace-nowrap text-ink"
                        aria-label={`Weekly volume ${displayTotal.formatted} ${units}`}
                    >
                        {displayTotal.formatted} {units}
                    </span>
                )}
                <div className="col-start-2 col-span-2 sm:col-span-1 min-w-0 text-xs text-pencil flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="whitespace-nowrap">{label}</span>
                    {qualityCount > 0 && (
                        <span className="border-l border-rule pl-2 text-ink font-semibold whitespace-nowrap">{qualityCount} quality {qualityCount === 1 ? 'session' : 'sessions'}</span>
                    )}
                    {actualVolume != null && (
                        <span className={`border-l border-rule pl-2 font-data font-bold whitespace-nowrap ${actualVolume > 0 ? 'text-ink' : 'text-pencil'}`}>
                            {actualVolume > 0 ? `✓ ${actualVolume} logged` : '0 logged'}
                        </span>
                    )}
                </div>
            </div>

            {/* Day rows */}
            <div>
                {week.workouts.map((workout, dayIndex) => {
                    const dayId = `week-${weekIndex}-day-${dayIndex}`;
                    return (
                        <DayCard
                            key={workout.dayOfWeek}
                            workout={workout}
                            units={units}
                            id={dayId}
                            weekIndex={weekIndex}
                            dayIndex={dayIndex}
                            paces={paces}
                            isOver={overId === dayId}
                            isActive={activeId === dayId}
                        />
                    );
                })}
            </div>
        </section>
    );
};
