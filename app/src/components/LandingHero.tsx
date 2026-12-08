import { useMemo, useState } from 'react';
import { format, addWeeks, addDays, startOfDay } from 'date-fns';
import clsx from 'clsx';
import { usePlanStore } from '../store/usePlanStore';
import { calculateTrainingPaces, formatTime, formatTimeHMS, parseTimeString } from '../lib/paceCalculator';
import { KM_PER_MILE } from '../lib/constants';
import { CalibrationForm } from './CalibrationForm';

/**
 * LandingHero — "morning sheet" landing (P0 fold-in, variant A).
 *
 * Subject: Pfitzinger-based training plans (5K → Marathon).
 * Audience: self-coached runners who own the books and log miles.
 * Job: get them calibrated (recent result, race day, units) and building.
 *
 * One plan chooser only — the schedule cards below this hero; the form here
 * omits the plan select. The recent result starts EMPTY for new runners
 * (store default is null), the pace band says so instead of presenting a
 * preset as theirs, and the race day is deferred until Build with the
 * computed suggestion labelled as a suggestion. Signature: the live pace
 * band — the paper wrist strip marathoners cut out and wear on race day.
 */
export const LandingHero = () => {
    const selectedPlanId = usePlanStore(s => s.selectedPlanId);
    const availablePlans = usePlanStore(s => s.availablePlans);
    const raceInput = usePlanStore(s => s.raceInput);
    const units = usePlanStore(s => s.units);

    const planInfo = availablePlans.find(p => p.id === selectedPlanId);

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
        <div className="w-full max-w-4xl mx-auto min-w-0">
            <p className="text-sm text-pencil">
                Plans from <em>Advanced Marathoning</em> and <em>Faster Road Racing</em>, by Pfitzinger, Douglas and Latter.
            </p>

            <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 mt-4 items-start min-w-0">
                <div className="min-w-0">
                    <h2
                        data-testid="landing-thesis"
                        className="font-display font-bold text-[2.6rem] min-[400px]:text-5xl sm:text-6xl leading-[0.95] text-ink text-balance"
                    >
                        Train from what you&rsquo;ve run.
                    </h2>
                    <p className="text-pencil text-sm sm:text-[15px] leading-relaxed mt-3 max-w-md">
                        Pick a Pfitzinger schedule, enter a recent result, and get every
                        workout with pace targets dated to your race day.
                    </p>

                    <div className="mt-6 border border-rule bg-card p-4 sm:p-5 shadow-sm min-w-0">
                        {/* No plan select here — the schedule cards below are
                            the one plan chooser; this line just names the pick. */}
                        <p className="text-xs text-pencil mb-4">
                            Plan:{' '}
                            <strong className="text-ink">{planInfo?.name ?? 'none selected'}</strong>
                            <span className="ml-2 border-l border-rule pl-2">
                                <a href="#plan-schedules" className="underline underline-offset-4 text-ink font-semibold">
                                    Change plan below
                                </a>
                            </span>
                        </p>
                        <CalibrationForm
                            idPrefix="landing"
                            size="regular"
                            showPlan={false}
                            dateValue={raceDate}
                            onDateChange={setRaceDate}
                            dateSuggestion={{ date: suggestedDate, weeks: planInfo?.weeks ?? 18 }}
                        />
                        <div className="mt-4 border-t border-rule pt-4">
                            <button
                                onClick={buildSchedule}
                                disabled={seconds == null}
                                aria-describedby="landing-build-hint"
                                aria-label={planInfo ? `Build my schedule for ${planInfo.name}` : 'Build my schedule'}
                                className="w-full sm:w-auto py-2.5 px-6 min-h-[44px] bg-marker hover:bg-marker/90 active:bg-marker/80 disabled:opacity-40 disabled:pointer-events-none text-paper font-bold text-sm transition-colors whitespace-normal min-[400px]:whitespace-nowrap"
                            >
                                Build my schedule
                            </button>
                            <p id="landing-build-hint" aria-live="polite" className="text-xs text-pencil mt-2">
                                {seconds == null
                                    ? 'Almost there — enter a recent finish time.'
                                    : `${planInfo?.weeks ?? ''}-week plan ending ${format(effectiveDate, 'EEE, MMM d, yyyy')}. You can change everything later.`}
                            </p>
                        </div>
                    </div>

                    <p className="text-[13px] text-pencil mt-3">
                        Works offline. Your link carries this setup, and the finished plan exports to your calendar.
                    </p>
                </div>

                {/* Signature: live pace band — honest when no result is entered. */}
                <figure aria-label="Pace band preview" className="lg:pt-2 min-w-0">
                    <div className="bg-card border border-rule shadow-lg min-w-0">
                        <div className="h-1.5 bg-marker" aria-hidden="true" />
                        <div className="px-4 sm:px-5 pt-3 pb-4 min-w-0">
                            <div className="flex items-baseline justify-between gap-3 min-w-0">
                                <figcaption className="text-xs font-semibold text-pencil truncate">
                                    Pace band
                                </figcaption>
                                <span className="font-data text-[11px] text-marker font-bold whitespace-nowrap shrink-0">
                                    {planInfo ? `${planInfo.type}, ${planInfo.weeks} wk` : 'Select a plan'}
                                </span>
                            </div>

                            <div aria-live="polite" className="mt-3">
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
                                        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 min-w-0">
                                            {splits.map(s => (
                                                <div
                                                    key={s.label}
                                                    className={clsx(
                                                        'px-2 py-2 border min-w-0',
                                                        s.isBase
                                                            ? 'border-marker bg-marker/5'
                                                            : 'border-rule bg-paper/60',
                                                    )}
                                                >
                                                    <dt
                                                        className={clsx(
                                                            'font-data text-[11px] font-bold',
                                                            s.isBase ? 'text-marker' : 'text-pencil',
                                                        )}
                                                    >
                                                        {s.label}
                                                        {s.isBase ? ' ★' : ''}
                                                    </dt>
                                                    <dd className="font-data font-bold text-sm sm:text-base text-ink tabular-nums leading-tight whitespace-nowrap">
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
                        </div>
                        <div className="pace-perf h-3 border-t border-rule bg-paper" aria-hidden="true" />
                    </div>
                    <p className="text-xs text-pencil mt-3">
                        {preview
                            ? 'Tear this off for race day — every workout in your plan carries these paces.'
                            : 'Your tear-off race-day pace band will appear here.'}
                    </p>
                </figure>
            </div>
        </div>
    );
};
