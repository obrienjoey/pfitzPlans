/**
 * PROTOTYPE (throwaway) — landing variants for the P0 audit fixes.
 * A — Morning sheet: sentence-case thesis, one calibration card, plan cards
 *     directly under Build (no duplicate plan <select>).
 * B — Guided steps: plan choice FIRST as step 1, live band sticky beside steps.
 * C — Race bib: the calibration IS a bib; distance tabs pick the plan below it.
 */
import { useState } from 'react';
import { format } from 'date-fns';
import clsx from 'clsx';
import { PlanSelector } from '../../components/PlanSelector';
import { usePlanStore } from '../../store/usePlanStore';
import type { PlanInfo } from '../../config';
import {
    ProtoPaceBand,
    ProtoDistanceField,
    ProtoTimeField,
    ProtoRaceDayField,
    ProtoUnitsField,
} from './p0Bits';
import { useProtoLandingForm } from './p0Shared';

const btnCls =
    'py-2.5 px-6 min-h-[44px] bg-marker hover:bg-marker/90 disabled:opacity-40 disabled:pointer-events-none text-paper font-data font-bold text-sm transition-colors';

function BuildBlock({ form, hintId }: { form: ReturnType<typeof useProtoLandingForm>; hintId: string }) {
    return (
        <div>
            <button
                type="button"
                onClick={form.build}
                disabled={form.missing.length > 0}
                aria-describedby={hintId}
                className={clsx(btnCls, 'w-full sm:w-auto')}
            >
                Build my schedule
            </button>
            <p id={hintId} aria-live="polite" className="text-xs text-pencil mt-2">
                {form.missing.length > 0
                    ? `Almost there — ${form.missing.join(', ')}.`
                    : `${form.planInfo?.weeks ?? ''}-week plan ending ${format(form.effectiveDate, 'EEE, MMM d, yyyy')}. You can change everything later.`}
            </p>
        </div>
    );
}

/* ── A · Morning sheet ─────────────────────────────────────────────────── */
export const VariantALanding = () => {
    const form = useProtoLandingForm();
    return (
        <div className="w-full max-w-4xl mx-auto">
            <p className="text-sm text-pencil">
                Plans from <em>Advanced Marathoning</em> and <em>Faster Road Racing</em>, by Pfitzinger, Douglas and Latter.
            </p>
            <h2 className="font-display font-bold text-[2.6rem] min-[400px]:text-5xl sm:text-6xl leading-[0.95] text-ink mt-3 text-balance">
                Train from what you&rsquo;ve run.
            </h2>
            <p className="text-pencil text-sm sm:text-[15px] leading-relaxed mt-3 max-w-md">
                Pick a Pfitzinger schedule, enter a recent result, and get every workout
                with pace targets dated to your race day.
            </p>

            <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 mt-6 items-start">
                <div className="border border-rule bg-card p-4 sm:p-5 shadow-sm min-w-0">
                    {/* No plan <select>: the cards below are the one plan chooser. */}
                    <p className="text-xs text-pencil mb-4">
                        Plan:{' '}
                        <strong className="text-ink">{form.planInfo?.name ?? 'none selected'}</strong>
                        {' · '}
                        <a href="#proto-plan-cards" className="underline underline-offset-4 text-ink font-semibold">
                            Change plan below
                        </a>
                    </p>
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <ProtoDistanceField id="pa-dist" value={form.distance} onChange={form.setDistance} />
                            <ProtoTimeField id="pa-time" value={form.timeText} onChange={form.setTimeText} />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <ProtoRaceDayField
                                datePrefix="pa-date"
                                raceDate={form.raceDate}
                                onRaceDate={form.setRaceDate}
                                suggestedDate={form.suggestedDate}
                                weeks={form.planInfo?.weeks ?? 18}
                            />
                            <ProtoUnitsField labelId="pa-units-label" units={form.units} onUnits={form.setUnits} />
                        </div>
                    </div>
                    <div className="mt-4 border-t border-rule pt-4">
                        <BuildBlock form={form} hintId="pa-build-hint" />
                    </div>
                </div>

                <ProtoPaceBand
                    preview={form.preview}
                    planInfo={form.planInfo}
                    distance={form.distance}
                    timeText={form.timeText}
                    units={form.units}
                />
            </div>

            <p className="text-[13px] text-pencil mt-4">
                Works offline. Your link carries this setup, and the finished plan exports to your calendar.
            </p>

            <div id="proto-plan-cards" className="border-t-2 border-ink pt-4 mt-10 mb-6 scroll-mt-24">
                <h2 className="font-display font-semibold text-2xl sm:text-3xl text-ink">Choose your schedule</h2>
                <p className="text-pencil text-sm mt-1 max-w-[68ch]">
                    Grouped by race distance. Higher mileage means faster — pick what your base supports.
                </p>
            </div>
            <PlanSelector selectedId={form.planId} onSelect={form.setPlanId} />
        </div>
    );
};

/* ── B · Guided steps ──────────────────────────────────────────────────── */
export const VariantBLanding = () => {
    const form = useProtoLandingForm();
    return (
        <div className="w-full max-w-5xl mx-auto">
            <p className="text-sm text-pencil">
                Plans from <em>Advanced Marathoning</em> and <em>Faster Road Racing</em>, by Pfitzinger, Douglas and Latter.
            </p>
            <h2 className="font-display font-bold text-[2.6rem] min-[400px]:text-5xl leading-[0.95] text-ink mt-3 text-balance">
                Three steps to your plan.
            </h2>

            <div className="grid gap-8 lg:grid-cols-[1fr_360px] mt-8 items-start">
                <div className="space-y-10 min-w-0">
                    <section>
                        <h3 className="font-display font-semibold text-2xl text-ink">
                            <span className="text-marker font-data text-base align-middle mr-2">1</span>
                            Choose your schedule
                        </h3>
                        <p className="text-pencil text-sm mt-1 mb-4 max-w-[68ch]">
                            Grouped by race distance. Higher mileage means faster — pick what your base supports.
                        </p>
                        <PlanSelector selectedId={form.planId} onSelect={form.setPlanId} />
                    </section>

                    <section>
                        <h3 className="font-display font-semibold text-2xl text-ink">
                            <span className="text-marker font-data text-base align-middle mr-2">2</span>
                            Tell us about a recent race
                        </h3>
                        <div className="border border-rule bg-card p-4 sm:p-5 shadow-sm mt-4 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <ProtoDistanceField id="pb-dist" value={form.distance} onChange={form.setDistance} />
                                <ProtoTimeField id="pb-time" value={form.timeText} onChange={form.setTimeText} />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <ProtoRaceDayField
                                    datePrefix="pb-date"
                                    raceDate={form.raceDate}
                                    onRaceDate={form.setRaceDate}
                                    suggestedDate={form.suggestedDate}
                                    weeks={form.planInfo?.weeks ?? 18}
                                />
                                <ProtoUnitsField labelId="pb-units-label" units={form.units} onUnits={form.setUnits} />
                            </div>
                        </div>
                    </section>
                </div>

                <div className="lg:sticky lg:top-24 space-y-4">
                    <h3 className="font-display font-semibold text-2xl text-ink">
                        <span className="text-marker font-data text-base align-middle mr-2">3</span>
                        Check your paces, then build
                    </h3>
                    <ProtoPaceBand
                        preview={form.preview}
                        planInfo={form.planInfo}
                        distance={form.distance}
                        timeText={form.timeText}
                        units={form.units}
                    />
                    <div className="border border-rule bg-card p-4 shadow-sm">
                        <p className="text-xs text-pencil mb-3">
                            <strong className="text-ink">{form.planInfo?.name}</strong>
                            <br />
                            Race day {format(form.effectiveDate, 'EEE, MMM d, yyyy')}
                            {form.raceDate ? '' : ' (suggested — change it in step 2)'}
                        </p>
                        <BuildBlock form={form} hintId="pb-build-hint" />
                    </div>
                </div>
            </div>
        </div>
    );
};

/* ── C · Race bib ──────────────────────────────────────────────────────── */
const TYPE_TABS = ['5K', '10K', 'Half Marathon', 'Marathon'] as const;

export const VariantCLanding = () => {
    const form = useProtoLandingForm();
    const availablePlans = usePlanStore((s) => s.availablePlans);
    const [tab, setTab] = useState<(typeof TYPE_TABS)[number]>(
        (TYPE_TABS as readonly string[]).includes(form.planInfo?.type ?? '')
            ? (form.planInfo!.type as (typeof TYPE_TABS)[number])
            : 'Marathon',
    );
    const tabPlans: PlanInfo[] = availablePlans.filter((p) => p.type === tab);

    return (
        <div className="w-full max-w-4xl mx-auto">
            <p className="text-sm text-pencil text-center">
                Plans from <em>Advanced Marathoning</em> and <em>Faster Road Racing</em>, by Pfitzinger, Douglas and Latter.
            </p>
            <h2 className="font-display font-bold uppercase text-[2.6rem] min-[400px]:text-5xl sm:text-6xl leading-[0.95] tracking-wide text-ink mt-4 text-center text-balance">
                You&rsquo;re on the start list.
            </h2>

            {/* The bib IS the calibration form. */}
            <div className="relative bg-card border border-rule shadow-xl mt-8 max-w-2xl mx-auto">
                <div className="h-2 bg-marker" aria-hidden="true" />
                <div className="px-5 sm:px-8 py-6 text-center">
                    <p className="font-data text-[11px] font-bold tracking-[0.18em] text-pencil">RACE DAY</p>
                    <p className="font-display font-bold text-5xl sm:text-6xl leading-none text-ink mt-1 tabular-nums">
                        {form.raceDate ? format(form.raceDate, 'MMM d') : format(form.suggestedDate, 'MMM d')}
                    </p>
                    <p className="font-data text-xs text-pencil mt-1">
                        {form.raceDate
                            ? format(form.raceDate, 'EEEE, yyyy')
                            : `${format(form.suggestedDate, 'EEEE, yyyy')} — suggested, ${form.planInfo?.weeks ?? 18} weeks out`}
                    </p>
                    <div className="flex items-center justify-center gap-2 mt-3">
                        <span className="font-data text-[11px] font-bold text-marker border border-marker px-2 py-1">
                            {form.planInfo ? `${form.planInfo.type} · ${form.planInfo.weeks} WK` : 'NO PLAN'}
                        </span>
                        <span className="font-data text-[11px] text-pencil">bib no. — your race, your date</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6 text-left">
                        <ProtoDistanceField id="pc-dist" value={form.distance} onChange={form.setDistance} />
                        <ProtoTimeField id="pc-time" value={form.timeText} onChange={form.setTimeText} />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 text-left items-start">
                        <ProtoRaceDayField
                            datePrefix="pc-date"
                            raceDate={form.raceDate}
                            onRaceDate={form.setRaceDate}
                            suggestedDate={form.suggestedDate}
                            weeks={form.planInfo?.weeks ?? 18}
                        />
                        <ProtoUnitsField labelId="pc-units-label" units={form.units} onUnits={form.setUnits} />
                    </div>
                </div>
                <div className="pace-perf h-3 border-t border-rule bg-paper" aria-hidden="true" />
                <div className="px-5 sm:px-8 py-4">
                    <ProtoPaceBand
                        preview={form.preview}
                        planInfo={form.planInfo}
                        distance={form.distance}
                        timeText={form.timeText}
                        units={form.units}
                    />
                </div>
            </div>

            <div className="flex justify-center mt-6">
                <BuildBlock form={form} hintId="pc-build-hint" />
            </div>

            {/* Plan picker: distance tabs, then that distance's plans. */}
            <div className="mt-12">
                <h3 className="font-display font-semibold text-2xl text-ink text-center">Pick your distance, then your plan</h3>
                <div className="flex flex-wrap justify-center gap-1 mt-4" role="tablist" aria-label="Race distance">
                    {TYPE_TABS.map((t) => (
                        <button
                            key={t}
                            type="button"
                            role="tab"
                            aria-selected={tab === t}
                            onClick={() => setTab(t)}
                            className={clsx(
                                'px-4 py-2 min-h-[44px] font-data text-xs font-bold border transition-colors',
                                tab === t
                                    ? 'bg-ink text-paper border-ink'
                                    : 'bg-card text-pencil border-rule hover:border-pencil/60 hover:text-ink',
                            )}
                        >
                            {t}
                        </button>
                    ))}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                    {tabPlans.map((plan) => {
                        const isSelected = form.planId === plan.id;
                        return (
                            <button
                                key={plan.id}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => form.setPlanId(plan.id)}
                                className={clsx(
                                    'p-4 border text-left bg-card transition-colors min-h-[96px]',
                                    isSelected
                                        ? 'border-marker ring-1 ring-marker/40 shadow-[inset_3px_0_0_rgb(var(--marker))]'
                                        : 'border-rule hover:border-pencil/60',
                                )}
                            >
                                <span className={clsx(
                                    'font-display font-semibold text-xl leading-tight',
                                    isSelected ? 'text-marker' : 'text-ink',
                                )}>
                                    {plan.name}
                                    {isSelected ? ' ✓' : ''}
                                </span>
                                <span className="block text-xs text-pencil mt-1.5 leading-relaxed line-clamp-2">
                                    {plan.description.replace(/"/g, '')}
                                </span>
                                <span className="block font-data text-xs font-semibold text-pencil mt-2">
                                    {plan.weeks} weeks
                                </span>
                            </button>
                        );
                    })}
                </div>
                <p className="text-center text-[11px] text-pencil mt-3">
                    Changing distance updates the suggested race day on your bib.
                </p>
            </div>
        </div>
    );
};
