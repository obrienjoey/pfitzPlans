import { useMemo, useState } from 'react';
import { format, addWeeks, addDays, startOfDay } from 'date-fns';
import clsx from 'clsx';
import { usePlanStore } from '../store/usePlanStore';
import { calculateTrainingPaces, formatTime, formatTimeHMS, parseTimeString } from '../lib/paceCalculator';
import { structuredMeta, formatPlanShortName, formatWeeklyVolume } from '../lib/planCatalog';
import { KM_PER_MILE } from '../lib/constants';
import { CalibrationForm } from './CalibrationForm';
import { PlanSelector } from './PlanSelector';

/**
 * LandingHero — "morning sheet" landing, sticky-rail layout (variant A fold-in).
 *
 * Subject: Pfitzinger-based training plans (5K → Marathon).
 * Audience: self-coached runners who own the books and log miles.
 * Job: get them calibrated (recent result, race day, units) and building.
 *
 * The catalogue sits left; the decision rail (selected plan, calibration,
 * Build, live pace band) sticks beside it on desktop and leads on mobile, so
 * changing a plan never requires scrolling away from — and back to — Build.
 * The recent result starts EMPTY for new runners (store default is null), the
 * pace band says so instead of presenting a preset as theirs, and the race
 * day is deferred until Build with the computed suggestion labelled as such.
 */
export const LandingHero = () => {
    const selectedPlanId = usePlanStore(s => s.selectedPlanId);
    const availablePlans = usePlanStore(s => s.availablePlans);
    const raceInput = usePlanStore(s => s.raceInput);
    const units = usePlanStore(s => s.units);
    const setPlanId = usePlanStore(s => s.setPlanId);

    const planInfo = availablePlans.find(p => p.id === selectedPlanId);

    // Base mileage lives here (not inside PlanSelector) so the rail can warn
    // when the picked plan starts well above what the runner currently covers.
    const [baseMi, setBaseMi] = useState<number | null>(null);
    const tooHardForBase = baseMi != null && planInfo?.startingMi != null && planInfo.startingMi > baseMi + 10;

    // Race day is local until Build: picking a date here must not flip the
    // app into the schedule before the runner chooses Build.
    const [raceDate, setRaceDate] = useState<Date | null>(null);

    const suggestedDate = useMemo(() => {
        const target = addWeeks(startOfDay(new Date()), planInfo?.weeks ?? 18);
        const day = target.getDay();
        const steps = day === 0 ? 0 : 7 - day;
        return addDays(target, steps);
    }, [planInfo?.weeks]);
    const effectiveDate = raceDate ?? suggestedDate;

    const seconds = parseTimeString(raceInput?.time);
    const preview = useMemo(() => {
        if (seconds == null) return null;
        try {
            return calculateTrainingPaces(
                { distance: raceInput!.distance, timeSeconds: seconds },
                planInfo?.type ?? 'Marathon',
            );
        } catch {
            return null;
        }
    }, [seconds, raceInput, planInfo?.type]);

    const buildSchedule = () => {
        if (seconds == null) return;
        usePlanStore.getState().setRaceDate(effectiveDate);
    };

    const splits = preview
        ? [
              { label: '5K', time: preview.equivalents['5K'], isBase: raceInput?.distance === '5K' },
              { label: '10K', time: preview.equivalents['10K'], isBase: raceInput?.distance === '10K' },
              { label: 'Half', time: preview.equivalents['Half Marathon'], isBase: raceInput?.distance === 'Half Marathon' },
              { label: 'Mar', time: preview.equivalents['Marathon'], isBase: raceInput?.distance === 'Marathon' },
          ]
        : [];

    const paceOf = (zone: 'Lactate Threshold' | 'VO2 Max') => {
        const range = preview?.paces[zone];
        if (!range) return '—';
        const conv = units === 'km'
            ? range
            : { min: range.min * KM_PER_MILE, max: range.max * KM_PER_MILE };
        return `${formatTime(conv.min)}${conv.min !== conv.max ? ` – ${formatTime(conv.max)}` : ''} /${units}`;
    };

    return (
        <div className="w-full max-w-6xl mx-auto min-w-0">
            <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:gap-10 items-start min-w-0">
                {/* Thesis — full width on desktop, first on mobile */}
                <div className="min-w-0 lg:col-span-2">
                    <h1
                        data-testid="landing-thesis"
                        className="font-display font-bold text-[2.6rem] min-[400px]:text-5xl sm:text-6xl leading-[0.95] text-ink text-balance"
                    >
                        Train from what you&rsquo;ve run.
                    </h1>
                    <p className="text-pencil text-sm leading-relaxed mt-3 max-w-[52ch]">
                        Pick a Pfitzinger schedule, enter a recent result, and get every
                        workout with pace targets dated to your race day.
                    </p>
                </div>

                {/* Decision rail — second on mobile (right after the thesis),
                    sticky right column on desktop. */}
                <aside className="order-2 lg:order-none lg:col-start-2 lg:row-start-2 lg:sticky lg:top-24 min-w-0" aria-label="Your decision">
                    <div className="bg-card border border-rule shadow-lg min-w-0">
                        <div className="h-1.5 bg-marker" aria-hidden="true" />
                        <div className="px-4 sm:px-5 pt-3 pb-4 min-w-0">
                            <div className="flex items-baseline justify-between gap-3 min-w-0">
                                <p className="text-xs font-semibold text-pencil truncate">Your plan</p>
                                <span className="font-data text-xs font-bold whitespace-nowrap shrink-0">
                                    {planInfo ? planInfo.type : 'Select a plan'}
                                </span>
                            </div>
                            <p className="font-display font-bold text-2xl leading-tight mt-1 text-ink">
                                {planInfo ? formatPlanShortName(planInfo, units) : 'none selected'}
                            </p>
                            {planInfo && (
                                <p className="font-data text-xs text-pencil mt-1">
                                    {structuredMeta(planInfo, units).replace(new RegExp(`^${planInfo.weeks} weeks · `), '')}
                                </p>
                            )}

                            <div className="mt-4">
                                <CalibrationForm
                                    idPrefix="landing"
                                    size="regular"
                                    showPlan={false}
                                    dateValue={raceDate}
                                    onDateChange={setRaceDate}
                                    datePlaceholder="Pick a date"
                                    dateSuggestion={{ date: suggestedDate, weeks: planInfo?.weeks ?? 18 }}
                                />
                            </div>

                            <div className="mt-4 border-t border-rule pt-4">
                                <button
                                    onClick={buildSchedule}
                                    disabled={seconds == null}
                                    aria-describedby="landing-build-hint"
                                    aria-label={planInfo ? `Build my schedule for ${planInfo.name}` : 'Build my schedule'}
                                    className="w-full py-2.5 px-6 min-h-[44px] bg-ink hover:bg-ink/90 active:bg-ink/80 disabled:opacity-40 disabled:pointer-events-none text-paper font-bold text-sm transition-colors whitespace-normal min-[400px]:whitespace-nowrap"
                                >
                                    Build my schedule
                                </button>
                                <p id="landing-build-hint" aria-live="polite" className="text-xs text-pencil mt-2 min-h-[2.25rem]">
                                    {seconds == null
                                        ? 'Enter a recent finish time to unlock your schedule.'
                                        : `Ends ${format(effectiveDate, 'EEE, MMM d, yyyy')}. You can adjust everything later.`}
                                </p>
                                {tooHardForBase && planInfo && planInfo.startingMi != null && (
                                    <p className="text-xs font-semibold text-ink border-l-[3px] border-marker pl-2 mt-2">
                                        Heads up: this plan starts at {formatWeeklyVolume(planInfo.startingMi, units)}, well above the
                                        base you picked. The step-down plan may serve you better.
                                    </p>
                                )}
                            </div>

                            <div className="pace-perf h-3 border-t border-rule mt-4" aria-hidden="true" />

                            {/* Live pace band, inside the rail */}
                            <figure aria-label="Pace band preview" className="mt-3 min-w-0">
                                <div aria-live="polite" className="min-w-0 min-h-[124px] flex flex-col justify-center">
                                    {preview ? (
                                        <>
                                            <p className="text-xs text-pencil">
                                                Your <span className="font-data text-ink font-bold">{raceInput?.time} {raceInput?.distance}</span> points to a{' '}
                                                <span className="font-data text-ink font-bold">
                                                    {formatTimeHMS(
                                                        preview.equivalents[
                                                            planInfo?.type === 'Half Marathon'
                                                                ? 'Half Marathon'
                                                                : planInfo?.type === '5K'
                                                                  ? '5K'
                                                                  : planInfo?.type === '10K'
                                                                    ? '10K'
                                                                    : 'Marathon'
                                                        ],
                                                    )}
                                                </span>{' '}
                                                {planInfo?.type ?? 'Marathon'}.
                                            </p>
                                            <dl className="grid grid-cols-2 sm:grid-cols-4 border-y border-rule bg-paper/40 mt-3 min-w-0">
                                                {splits.map((s, idx) => (
                                                    <div
                                                        key={s.label}
                                                        className={clsx(
                                                            'px-2.5 py-2 min-w-0',
                                                            idx % 2 === 1 && 'border-l border-rule',
                                                            idx >= 2 && 'border-t sm:border-t-0 sm:border-l border-rule',
                                                            s.isBase && 'bg-ink/[0.06]',
                                                        )}
                                                    >
                                                        <dt
                                                            className={clsx(
                                                                'font-data text-xs font-bold whitespace-nowrap',
                                                                s.isBase ? 'text-ink' : 'text-pencil',
                                                            )}
                                                        >
                                                            {s.label}
                                                            {s.isBase ? ' ★' : ''}
                                                        </dt>
                                                        <dd className="font-data font-bold text-sm text-ink tabular-nums leading-tight whitespace-nowrap mt-0.5">
                                                            {formatTimeHMS(s.time)}
                                                        </dd>
                                                    </div>
                                                ))}
                                            </dl>
                                            <p className="text-xs text-pencil mt-3 flex flex-wrap gap-x-4 gap-y-1">
                                                <span>LT <span className="font-data font-bold text-ink tabular-nums">{paceOf('Lactate Threshold')}</span></span>
                                                <span>VO₂ <span className="font-data font-bold text-ink tabular-nums">{paceOf('VO2 Max')}</span></span>
                                            </p>
                                        </>
                                    ) : (
                                        <div className="border border-dashed border-pencil/50 bg-paper/60 px-3 py-4 text-center">
                                            <p className="text-sm font-bold text-ink">No result entered yet</p>
                                            <p className="text-xs text-pencil mt-1 leading-relaxed">
                                                Type a recent finish time and this band fills in with your
                                                goal time and training paces. Nothing here is guessed.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </figure>
                        </div>
                        <div className="pace-perf h-3 border-t border-rule bg-paper" aria-hidden="true" />
                    </div>
                    <p className="text-xs text-pencil mt-3">
                        {preview
                            ? 'Tear-off pace band for race day, carried into every workout.'
                            : 'Your tear-off race-day pace band will appear here.'}
                    </p>
                </aside>

                {/* Catalogue — left column on desktop, below the rail on mobile */}
                <div className="order-3 lg:order-none lg:col-start-1 lg:row-start-2 min-w-0">
                    <div id="plan-schedules" className="border-t-2 border-ink pt-4 mb-5 scroll-mt-24">
                        <h2 className="font-display font-semibold text-xl sm:text-2xl text-ink">
                            Choose your schedule
                        </h2>
                        <p className="text-pencil text-sm mt-1 max-w-[68ch]">
                            Grouped by race distance. Pick the volume your current base supports.
                        </p>
                    </div>
                    <PlanSelector
                        selectedId={selectedPlanId}
                        onSelect={setPlanId}
                        baseMi={baseMi}
                        onBaseMiChange={setBaseMi}
                    />
                </div>
            </div>

            <div className="mt-6 pt-4 border-t border-rule flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-pencil">
                <p>
                    Plans from <em>Advanced Marathoning</em> and <em>Faster Road Racing</em>, by Pfitzinger, Douglas and Latter.
                </p>
                <p>
                    Works offline. Your link carries this setup, and the finished plan exports to your calendar.
                </p>
            </div>
        </div>
    );
};
