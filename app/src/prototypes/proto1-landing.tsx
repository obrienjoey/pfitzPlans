/**
 * PROTOTYPE 1 of 3 — Landing reorder. THROWAWAY.
 * Question: Can goal distance + selected plan + calibration + Build live in one
 * decision block, without scrolling away and back?
 * A = sticky decision rail beside the catalogue · B = one-sheet stepper ·
 * C = comparison ledger + build rail. State is local; Build is a stub that
 * surfaces the would-be state. Delete this file to discard.
 */
import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import clsx from 'clsx';
import { PLANS, TYPE_ORDER, paceText, planById, previewFor, specLine, suggestedRaceDate, whoFor, type GoalType } from './fixtures';
import { planFitsBase } from '../lib/planCatalog';
import type { PlanInfo } from '../types';

const BASES: Array<{ label: string; value: number }> = [
    { label: 'Under 20', value: 15 }, { label: '20s', value: 25 }, { label: '30s', value: 35 },
    { label: '40s', value: 45 }, { label: '50s', value: 55 }, { label: '60+', value: 65 },
];

const labelCls = 'block text-xs font-semibold text-ink mb-1.5';
const controlCls = 'w-full bg-paper border border-rule px-3 py-2 text-sm text-ink outline-none';

function useDecision() {
    const [planId, setPlanId] = useState('pfitz_18_55_4th');
    const [dist, setDist] = useState('10K');
    const [time, setTime] = useState('');
    const [units, setUnits] = useState<'mi' | 'km'>('mi');
    const [baseMi, setBaseMi] = useState<number | null>(null);
    const [built, setBuilt] = useState(false);
    const plan = planById(planId) ?? PLANS[0];
    const raceDate = useMemo(() => suggestedRaceDate(plan?.weeks ?? 18), [plan?.weeks]);
    const preview = previewFor(dist, time, plan?.type ?? 'Marathon');
    const tooHard = baseMi != null && plan != null && plan.startingMi != null && plan.startingMi > baseMi + 10;
    const summary = built && plan
        ? `Prototype only — would build “${plan.shortName ?? plan.name}” (${plan.weeks} weeks, ending ${format(raceDate, 'EEE, MMM d, yyyy')}) from a ${dist} in ${time}. Nothing was saved.`
        : null;
    return { planId, setPlanId, dist, setDist, time, setTime, units, setUnits, baseMi, setBaseMi, plan, raceDate, preview, tooHard, built, setBuilt, summary };
}
type Decision = ReturnType<typeof useDecision>;

function BaseChips({ d, compact = false }: { d: Decision; compact?: boolean }) {
    return (
        <div>
            <p className={labelCls}>Your current weekly mileage {compact && <span className="text-pencil font-normal">(optional)</span>}</p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Current weekly mileage">
                {BASES.map((b) => (
                    <button key={b.value} type="button" aria-pressed={d.baseMi === b.value}
                        onClick={() => d.setBaseMi((p) => (p === b.value ? null : b.value))}
                        className={clsx('px-2.5 py-1.5 text-xs font-bold border min-h-[36px]', d.baseMi === b.value ? 'bg-ink text-paper border-ink' : 'bg-paper text-pencil border-rule hover:text-ink')}>
                        {b.label} mi/wk
                    </button>
                ))}
            </div>
        </div>
    );
}

function CalibrationFields({ d }: { d: Decision }) {
    return (
        <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label htmlFor="p1-dist" className={labelCls}>Recent result</label>
                    <select id="p1-dist" className={controlCls} value={d.dist} onChange={(e) => d.setDist(e.target.value)}>
                        {['5K', '10K', '15K', 'Half Marathon', 'Marathon'].map((x) => <option key={x}>{x}</option>)}
                    </select>
                </div>
                <div>
                    <label htmlFor="p1-time" className={labelCls}>Finish time</label>
                    <input id="p1-time" className={clsx(controlCls, 'font-data')} placeholder="45:00" value={d.time} onChange={(e) => d.setTime(e.target.value)} inputMode="numeric" />
                </div>
            </div>
            <p className="text-xs text-pencil">Race day <span className="font-data text-ink">{format(d.raceDate, 'EEE, MMM d, yyyy')}</span> ({d.plan?.weeks}-week suggestion) · change it after building, anytime.</p>
            <div className="flex border border-rule bg-paper p-0.5 w-fit" role="group" aria-label="Units">
                {(['mi', 'km'] as const).map((u) => (
                    <button key={u} type="button" aria-pressed={d.units === u} onClick={() => d.setUnits(u)}
                        className={clsx('px-4 py-1.5 text-xs font-semibold min-h-[36px]', d.units === u ? 'bg-ink text-paper' : 'text-pencil hover:text-ink')}>
                        {u === 'mi' ? 'Miles' : 'Kilometres'}
                    </button>
                ))}
            </div>
        </div>
    );
}

function BuildBlock({ d }: { d: Decision }) {
    const ready = d.preview != null;
    return (
        <div>
            <button type="button" disabled={!ready} onClick={() => d.setBuilt(true)}
                className="w-full py-3 bg-marker text-paper font-bold text-sm disabled:opacity-40 hover:bg-marker/90 min-h-[48px] transition-colors">
                Build my schedule
            </button>
            <p className="text-xs text-pencil mt-2" aria-live="polite">
                {d.summary ?? (ready
                    ? `${d.plan?.weeks}-week plan · goal ${d.plan?.type} ≈ ${d.preview!.goalTime}. You can change everything later.`
                    : 'Almost there — enter a recent finish time.')}
            </p>
            {d.tooHard && !d.summary && (
                <p className="text-xs font-semibold border-l-[3px] border-marker pl-2 mt-2 text-ink">
                    Heads up: this plan starts at {d.plan?.startingMi} mi/wk and your base is in the {BASES.find((b) => b.value === d.baseMi)?.label}s. Consider the step-down plan.
                </p>
            )}
        </div>
    );
}

// ── Variant A: catalogue left, sticky decision rail right ──────────────────
export const LandingVariantA = () => {
    const d = useDecision();
    return (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] items-start">
            <div className="min-w-0">
                <h2 className="font-display font-bold text-4xl sm:text-5xl leading-[0.95]">Train from what you&rsquo;ve run.</h2>
                <p className="text-pencil text-sm mt-3 max-w-[60ch]">Pick a schedule on the left — your decision panel stays put on the right while you browse. Nothing to scroll back for.</p>
                <BaseChips d={d} compact />
                {TYPE_ORDER.map((type) => (
                    <section key={type} className="mt-6">
                        <h3 className="font-display font-semibold text-2xl">{type}</h3>
                        <div className="mt-2 divide-y divide-rule border border-rule bg-card">
                            {PLANS.filter((p) => p.type === type).map((p) => {
                                const sel = p.id === d.planId;
                                const fits = planFitsBase(p, d.baseMi);
                                return (
                                    <button key={p.id} type="button" onClick={() => d.setPlanId(p.id)} aria-pressed={sel}
                                        className={clsx('w-full text-left px-3 py-2.5 min-h-[52px] flex items-center gap-3 transition-colors', sel ? 'bg-ink/[0.04] shadow-[inset_3px_0_0_rgb(var(--ink))]' : 'hover:bg-ink/[0.02]')}>
                                        <span className={clsx('w-4 h-4 flex-none border flex items-center justify-center text-[10px] font-bold', sel ? 'bg-ink text-paper border-ink' : 'border-pencil/50 text-transparent')}>✓</span>
                                        <span className="flex-1 min-w-0">
                                            <span className="block font-display font-semibold text-lg leading-tight">{p.shortName ?? p.name}</span>
                                            <span className="block text-xs text-pencil font-data">{specLine(p)}</span>
                                        </span>
                                        {fits && <span className="text-xs font-bold flex-none">Fits your base</span>}
                                        {sel && <span className="text-xs font-bold flex-none">Selected</span>}
                                    </button>
                                );
                            })}
                        </div>
                    </section>
                ))}
            </div>
            <aside className="lg:sticky lg:top-24 bg-card border border-rule shadow-sm min-w-0" aria-label="Your decision">
                <div className="h-1.5 bg-marker" aria-hidden="true" />
                <div className="p-4 sm:p-5 space-y-4">
                    <div>
                        <p className="text-xs font-bold text-pencil">Your plan</p>
                        <p className="font-display font-bold text-2xl leading-tight mt-0.5">{d.plan?.shortName ?? d.plan?.name}</p>
                        <p className="text-xs text-pencil font-data mt-1">{specLine(d.plan as PlanInfo)}</p>
                        <p className="text-xs text-pencil mt-1">{whoFor(d.plan as PlanInfo)}</p>
                    </div>
                    <CalibrationFields d={d} />
                    <BuildBlock d={d} />
                    <div className="pace-perf h-3 border-t border-rule bg-paper" aria-hidden="true" />
                    <p className="text-xs text-pencil">{d.preview ? `Goal ${d.plan?.type} ≈ ${d.preview.goalTime} · LT ${paceText(d.preview.paces, 'Lactate Threshold', d.units)} — these paces fill every workout once built.` : 'Your pace band fills in as soon as a valid time is typed.'}</p>
                </div>
            </aside>
        </div>
    );
};

// ── Variant B: one sheet, sequential steps, Build inside the sheet ─────────
export const LandingVariantB = () => {
    const d = useDecision();
    const [goal, setGoal] = useState<GoalType>('Marathon');
    const plansForGoal = PLANS.filter((p) => p.type === goal);
    const pickGoal = (t: GoalType) => {
        setGoal(t);
        const first = PLANS.find((p) => p.type === t);
        if (first) d.setPlanId(first.id);
    };
    return (
        <div className="max-w-3xl mx-auto">
            <h2 className="font-display font-bold text-4xl sm:text-5xl leading-[0.95]">Train from what you&rsquo;ve run.</h2>
            <div className="mt-5 bg-card border-2 border-ink shadow-sm">
                <div className="flex items-baseline justify-between px-4 sm:px-6 pt-4">
                    <p className="font-display font-bold text-xl">RacePlans · build sheet</p>
                    <p className="font-data text-xs text-pencil">{goal} · {d.plan?.weeks} wks</p>
                </div>
                <div className="px-4 sm:px-6 pb-6 pt-2 space-y-7">
                    <section aria-label="Step 1 goal distance">
                        <p className="text-sm font-bold"><span className="font-display text-marker text-xl mr-2">1</span>What are you racing?</p>
                        <div className="grid grid-cols-4 gap-2 mt-3" role="group" aria-label="Goal distance">
                            {TYPE_ORDER.map((t) => (
                                <button key={t} type="button" onClick={() => pickGoal(t)} aria-pressed={goal === t}
                                    className={clsx('py-3 px-1 border font-display font-bold text-base sm:text-lg min-h-[52px]', goal === t ? 'bg-ink text-paper border-ink' : 'border-rule bg-paper text-ink hover:border-pencil')}>
                                    {t}
                                </button>
                            ))}
                        </div>
                        <div className="mt-4 max-w-sm"><BaseChips d={d} compact /></div>
                    </section>
                    <section aria-label="Step 2 choose plan">
                        <p className="text-sm font-bold"><span className="font-display text-marker text-xl mr-2">2</span>Pick a schedule — only {goal} plans, best fits first</p>
                        <div className="mt-3 divide-y divide-rule border border-rule">
                            {[...plansForGoal].sort((a, b) => {
                                const fa = planFitsBase(a, d.baseMi) ? 0 : 1;
                                const fb = planFitsBase(b, d.baseMi) ? 0 : 1;
                                return fa - fb || (a.startingMi ?? 0) - (b.startingMi ?? 0);
                            }).map((p) => {
                                const sel = p.id === d.planId;
                                return (
                                    <button key={p.id} type="button" onClick={() => d.setPlanId(p.id)} aria-pressed={sel}
                                        className={clsx('w-full text-left px-3 py-3 flex items-center gap-3 min-h-[56px]', sel ? 'bg-ink/[0.04] shadow-[inset_3px_0_0_rgb(var(--marker))]' : 'hover:bg-ink/[0.02]')}>
                                        <span className={clsx('w-4 h-4 flex-none rounded-full border-2', sel ? 'border-marker bg-marker' : 'border-pencil/60')} aria-hidden="true" />
                                        <span className="flex-1 min-w-0">
                                            <span className="block font-semibold text-sm">{p.shortName ?? p.name} <span className="font-data text-pencil font-normal">· {p.startingMi}→{p.peakMi} mi/wk</span></span>
                                            <span className="block text-xs text-pencil">{whoFor(p)}</span>
                                        </span>
                                        {planFitsBase(p, d.baseMi) && <span className="text-xs font-bold flex-none">Fits your base</span>}
                                    </button>
                                );
                            })}
                        </div>
                    </section>
                    <section aria-label="Step 3 calibrate and build">
                        <p className="text-sm font-bold"><span className="font-display text-marker text-xl mr-2">3</span>Calibrate and build</p>
                        <div className="mt-3 grid sm:grid-cols-[1fr_auto] gap-4 items-start">
                            <CalibrationFields d={d} />
                            <div className="sm:w-56 bg-paper border border-rule p-3">
                                <p className="text-xs font-bold text-pencil">Pace band</p>
                                {d.preview ? (
                                    <p className="font-data text-sm mt-1">Goal ≈ <strong>{d.preview.goalTime}</strong><br />LT {paceText(d.preview.paces, 'Lactate Threshold', d.units)}<br />VO2 {paceText(d.preview.paces, 'VO2 Max', d.units)}</p>
                                ) : <p className="text-xs text-pencil mt-1">Enter a finish time and your goal pace appears here.</p>}
                            </div>
                        </div>
                        <div className="mt-4 border-t border-rule pt-4 max-w-sm"><BuildBlock d={d} /></div>
                    </section>
                </div>
            </div>
            <p className="text-xs text-pencil mt-3">The catalogue below the fold is gone — the sheet is the whole decision. Changing the goal re-filters step 2 instantly.</p>
        </div>
    );
};

// ── Variant C: ruled ledger to compare, build rail to finish ───────────────
export const LandingVariantC = () => {
    const d = useDecision();
    return (
        <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr] items-start">
            <div className="min-w-0">
                <h2 className="font-display font-bold text-4xl sm:text-5xl leading-[0.95]">Train from what you&rsquo;ve run.</h2>
                <p className="text-pencil text-sm mt-3 max-w-[62ch]">Every plan on one ruled ledger. Scan the build columns, tick a row, finish in the rail — the rail never scrolls away on desktop.</p>
                <div className="mt-4 max-w-md"><BaseChips d={d} compact /></div>
                <div className="mt-4 border border-rule bg-card overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[560px]">
                        <thead>
                            <tr className="border-b-2 border-ink text-xs text-pencil">
                                <th className="px-3 py-2 font-semibold w-8" aria-label="Select" />
                                <th className="px-2 py-2 font-semibold">Plan</th>
                                <th className="px-2 py-2 font-semibold font-data">Wks</th>
                                <th className="px-2 py-2 font-semibold font-data">Starts</th>
                                <th className="px-2 py-2 font-semibold font-data">Peaks</th>
                                <th className="px-3 py-2 font-semibold">Who it’s for</th>
                            </tr>
                        </thead>
                        <tbody>
                            {TYPE_ORDER.map((type) => (
                                <LedgerGroup key={type} type={type} d={d} />
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            <aside className="xl:sticky xl:top-24 bg-card border-2 border-ink p-4 sm:p-5 space-y-4 min-w-0" aria-label="Build rail">
                <p className="text-xs font-bold text-pencil">Build rail</p>
                <div>
                    <p className="font-display font-bold text-2xl leading-tight">{d.plan?.shortName ?? d.plan?.name}</p>
                    <p className="text-xs text-pencil font-data mt-1">{d.plan ? specLine(d.plan) : ''}</p>
                </div>
                <CalibrationFields d={d} />
                <BuildBlock d={d} />
            </aside>
        </div>
    );
};

function LedgerGroup({ type, d }: { type: GoalType; d: Decision }) {
    return (
        <>
            <tr className="bg-paper border-b border-rule">
                <td colSpan={6} className="px-3 py-1.5 font-display font-bold text-base">{type}</td>
            </tr>
            {PLANS.filter((p) => p.type === type).map((p) => {
                const sel = p.id === d.planId;
                return (
                    <tr key={p.id} onClick={() => d.setPlanId(p.id)} aria-selected={sel}
                        className={clsx('border-b border-rule cursor-pointer hover:bg-ink/[0.02] min-h-[44px]', sel && 'bg-ink/[0.04] shadow-[inset_3px_0_0_rgb(var(--ink))]')}>
                        <td className="px-3 py-2.5 text-center">{sel ? <span className="font-bold">✓</span> : <span className="inline-block w-3.5 h-3.5 border border-pencil/60 align-middle" aria-hidden="true" />}</td>
                        <td className="px-2 py-2.5 font-semibold text-sm">{p.shortName ?? p.name}{planFitsBase(p, d.baseMi) && <span className="block text-[11px] font-bold">✓ Fits your base</span>}</td>
                        <td className="px-2 py-2.5 font-data text-sm">{p.weeks}</td>
                        <td className="px-2 py-2.5 font-data text-sm">{p.startingMi}</td>
                        <td className="px-2 py-2.5 font-data text-sm">{p.peakMi}</td>
                        <td className="px-3 py-2.5 text-xs text-pencil">{whoFor(p)}</td>
                    </tr>
                );
            })}
        </>
    );
}
