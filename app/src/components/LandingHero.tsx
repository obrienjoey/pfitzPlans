import { useMemo } from 'react';
import { usePlanStore } from '../store/usePlanStore';
import { calculateTrainingPaces, formatTime, formatTimeHMS, parseTimeString } from '../lib/paceCalculator';
import { KM_PER_MILE } from '../lib/constants';
import { CalibrationForm } from './CalibrationForm';

interface LandingHeroProps {
    defaultDate: Date;
}

/**
 * LandingHero — logbook-cover thesis for the empty state.
 *
 * Subject: Pfitzinger-based training plans (5K → Marathon).
 * Audience: self-coached runners who own the books and log miles.
 * Job: get them calibrated (plan, recent result, race day, units) and building.
 *
 * Signature: a live pace band — the paper wrist strip marathoners cut out
 * and wear on race day — recomputed from the benchmark input. One tactile
 * print artifact; everything around it stays quiet.
 */
export const LandingHero = ({ defaultDate }: LandingHeroProps) => {
    const selectedPlanId = usePlanStore(s => s.selectedPlanId);
    const availablePlans = usePlanStore(s => s.availablePlans);
    const raceInput = usePlanStore(s => s.raceInput);
    const raceDate = usePlanStore(s => s.raceDate);
    const units = usePlanStore(s => s.units);

    const planInfo = availablePlans.find(p => p.id === selectedPlanId);

    const preview = useMemo(() => {
        if (!raceInput) return null;
        const secs = parseTimeString(raceInput.time);
        if (!secs) return null;
        try {
            return calculateTrainingPaces(
                { distance: raceInput.distance, timeSeconds: secs },
                planInfo?.type ?? 'Marathon',
            );
        } catch {
            return null;
        }
    }, [raceInput, planInfo?.type]);

    const buildSchedule = () => {
        usePlanStore.getState().setRaceDate(raceDate || defaultDate);
    };

    const shortResult = (t?: string) => (t ?? '').replace(/^0:/, '');

    const splits = preview
        ? [
              { label: '5K', time: preview.equivalents['5K'], isBase: raceInput?.distance === '5K' },
              { label: '10K', time: preview.equivalents['10K'], isBase: raceInput?.distance === '10K' },
              { label: 'HM', time: preview.equivalents['Half Marathon'], isBase: raceInput?.distance === 'Half Marathon' },
              { label: 'Mar', time: preview.equivalents['Marathon'], isBase: raceInput?.distance === 'Marathon' },
          ]
        : [];

    return (
        <div className="w-full max-w-4xl mx-auto mt-2 sm:mt-6 min-w-0 max-w-full">
            <p className="text-sm text-pencil animate-slide-up">
                Plans from <em>Advanced Marathoning</em> and <em>Faster Road Racing</em>, by Pfitzinger, Douglas and Latter.
            </p>

            <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 mt-4 items-start min-w-0">
                {/* Thesis */}
                <div className="animate-slide-up min-w-0 max-w-full" style={{ animationDelay: '60ms' }}>
                    <h2 data-testid="landing-thesis" className="font-display font-bold uppercase text-[2.6rem] min-[400px]:text-5xl sm:text-6xl leading-[0.92] tracking-wide text-ink text-balance max-w-full">
                        Train from what{' '}
                        <span className="relative inline-block whitespace-nowrap ml-2 -mr-2">
                            <span aria-hidden="true" className="pen-circle pointer-events-none absolute inset-0 -m-0.5" />
                            you&rsquo;ve run
                        </span>
                    </h2>
                    <p className="text-pencil text-sm sm:text-[15px] leading-relaxed mt-4 max-w-md">
                        Pick a Pfitzinger schedule, enter a recent result, and get every
                        workout with pace targets dated to your race day.
                    </p>

                    {/* Calibration — the shared form: plan, result, race day, units */}
                    <div className="mt-6 border border-rule bg-card p-4 sm:p-5 shadow-sm min-w-0 max-w-full">
                        <CalibrationForm
                            idPrefix="landing"
                            size="regular"
                            dateValue={raceDate || defaultDate}
                            onDateChange={(d) => usePlanStore.getState().setRaceDate(d)}
                        />
                        <div className="flex flex-col gap-2 mt-4">
                            <button
                                onClick={buildSchedule}
                                aria-label={planInfo ? `Build my schedule for ${planInfo.name}` : 'Build my schedule'}
                                className="w-full sm:w-auto py-2.5 px-6 min-h-[44px] bg-marker hover:bg-marker/90 active:bg-marker/80 text-paper font-data font-bold text-sm transition-colors rounded-none whitespace-normal min-[400px]:whitespace-nowrap"
                            >
                                Build my schedule
                            </button>
                            <p aria-live="polite" className="text-xs text-pencil min-w-0">
                                {planInfo ? (
                                    <>Selected: <strong className="text-ink">{planInfo.name}</strong></>
                                ) : (
                                    'Choose a schedule below'
                                )}
                            </p>
                        </div>
                    </div>

                    <p className="text-[13px] text-pencil mt-3">
                        Works offline. Your link carries this setup, and the finished plan exports to your calendar.
                    </p>
                </div>

                {/* Signature: live pace band */}
                <figure
                    id="pace-band"
                    className="lg:pt-2 animate-slide-up min-w-0 max-w-full scroll-mt-24"
                    style={{ animationDelay: '140ms' }}
                    aria-label="Live pace band preview"
                >
                    <div className="-rotate-1 origin-top-left min-w-0 max-w-full">
                        <div className="bg-card border border-rule shadow-lg overflow-hidden max-w-full">
                            <div className="h-1.5 bg-marker" aria-hidden="true" />
                            <div className="px-4 sm:px-5 pt-3 pb-4 min-w-0">
                                <div className="flex items-baseline justify-between gap-3 min-w-0">
                                    <figcaption className="font-data text-[11px] font-semibold text-pencil truncate min-w-0">
                                        Pace band — cut here
                                    </figcaption>
                                    <span className="font-data text-[11px] text-marker font-bold whitespace-nowrap shrink-0">
                                        {planInfo ? `${planInfo.type} · ${planInfo.weeks} wk` : 'Select a plan'}
                                    </span>
                                </div>

                                <div aria-live="polite" className="mt-3">
                                    {preview ? (
                                        <>
                                            <p className="font-data text-xs text-pencil">
                                                From your{' '}
                                                <span className="text-ink font-bold">
                                                    {shortResult(raceInput?.time)} {raceInput?.distance}
                                                </span>{' '}
                                                → goal{' '}
                                                <span className="text-ink font-bold">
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
                                                </span>
                                            </p>
                                            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 min-w-0">
                                                {splits.map(s => (
                                                    <div
                                                        key={s.label}
                                                        className={
                                                            s.isBase
                                                                ? 'border border-marker bg-marker/5 px-2 py-2 min-w-0 overflow-hidden'
                                                                : 'border border-rule bg-paper/60 px-2 py-2 min-w-0 overflow-hidden'
                                                        }
                                                    >
                                                        <dt
                                                            className={
                                                                s.isBase
                                                                    ? 'font-data text-[10px] font-bold text-marker'
                                                                    : 'font-data text-[10px] font-bold text-pencil'
                                                            }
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
                                            <p className="font-data text-[11px] text-pencil mt-3 tabular-nums">
                                                LT{' '}
                                                <span className="text-ink font-bold">
                                                    {preview.paces['Lactate Threshold']
                                                        ? `${formatTime(units === 'km' ? preview.paces['Lactate Threshold'].min : preview.paces['Lactate Threshold'].min * KM_PER_MILE)}/${units}`
                                                        : '—'}
                                                </span>
                                                {'  ·  '}VO₂{' '}
                                                <span className="text-ink font-bold">
                                                    {preview.paces['VO2 Max']
                                                        ? `${formatTime(units === 'km' ? preview.paces['VO2 Max'].min : preview.paces['VO2 Max'].min * KM_PER_MILE)}/${units}`
                                                        : '—'}
                                                </span>
                                                <span className="hidden lg:inline">
                                                    {'  ·  '}worn on race day, earned in training
                                                </span>
                                            </p>
                                        </>
                                    ) : (
                                        <p className="font-data text-xs text-pencil">
                                            Enter a recent finish time to tear off your band.
                                        </p>
                                    )}
                                </div>
                            </div>
                            {/* Perforated tear edge */}
                            <div
                                className="pace-perf h-3 border-t border-rule bg-paper"
                                aria-hidden="true"
                            />
                        </div>
                        <p className="font-data text-[11px] text-pencil mt-3 lg:pl-1">
                            {planInfo ? planInfo.name : 'Choose a schedule below'} — every workout
                            dated to your race.
                        </p>
                    </div>
                </figure>
            </div>
        </div>
    );
};
