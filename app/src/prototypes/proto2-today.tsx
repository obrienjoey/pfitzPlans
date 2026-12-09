/**
 * PROTOTYPE 2 of 3 — Today first on the plan page. THROWAWAY.
 * Question: Does leading with today’s workout (linked to its week) beat leading
 * with pace reference material?
 * A = bib becomes an action card · B = current week sheet opens first ·
 * C = sticky week strip + next-up horizon. Fixture week is anchored to the real
 * today; "Mark done" is local state only. Delete this file to discard.
 */
import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import clsx from 'clsx';
import { buildFixtureWeeks, paceText, scrollToId, type FixtureDay, type FixtureWeek } from './fixtures';
import { calculateTrainingPaces } from '../lib/paceCalculator';
import { zoneColor } from '../lib/zoneColors';

const PACES = (() => {
    try { return calculateTrainingPaces({ distance: '10K', timeSeconds: 2700 }, 'Marathon').paces; } catch { return undefined; }
})();

const WEEK_ID = (n: number) => `proto2-week-${n}`;

function DayRow({ day, expanded = false, done = false }: { day: FixtureDay; expanded?: boolean; done?: boolean }) {
    return (
        <div className={clsx('flex items-center gap-3 px-3 sm:px-4 py-2.5 border-b border-rule last:border-b-0 min-h-[52px]', day.isToday && 'bg-marker/[0.06] shadow-[inset_3px_0_0_rgb(var(--marker))]')}>
            <span className="w-14 flex-none">
                <span className={clsx('relative inline-block px-1.5 py-0.5 font-data text-xs', day.isToday ? 'text-marker font-bold' : 'text-pencil')}>
                    {day.isToday && <span aria-hidden="true" className="pen-circle pointer-events-none absolute inset-0 -m-0.5" />}
                    {day.label}
                </span>
            </span>
            <span className="flex-1 min-w-0">
                <span className={clsx('block text-sm truncate', day.isRest && 'italic text-pencil', done && 'line-through opacity-60')} style={!day.isRest ? { borderLeft: '2px solid var(--ink)', paddingLeft: 6 } : undefined}>
                    {day.title} {day.isToday && <span className="text-marker text-xs font-bold">· today</span>}
                </span>
                {expanded && day.detail && <span className="block text-xs text-pencil mt-0.5">{day.detail}</span>}
                {expanded && !day.isRest && <span className="block font-data text-xs mt-0.5">{paceText(PACES, day.zone, 'mi')} · {day.zone}</span>}
            </span>
            <span className="h-2.5 w-2.5 rounded-full flex-none" style={{ backgroundColor: zoneColor(day.zone) ?? 'transparent' }} aria-hidden="true" />
            <span className="font-data font-bold text-sm w-20 text-right flex-none">{day.distance}</span>
        </div>
    );
}

function WeekSheet({ week, openToday = false, doneToday = false }: { week: FixtureWeek; openToday?: boolean; doneToday?: boolean }) {
    const isCurrent = week.days.some((d) => d.isToday);
    return (
        <section id={WEEK_ID(week.weekNumber)} className="scroll-mt-28 bg-card border border-rule" style={isCurrent ? { boxShadow: '0 0 0 1.5px rgb(var(--marker))' } : undefined} aria-label={`Week ${week.weekNumber}`}>
            <div className="flex items-center gap-3 px-3 sm:px-5 py-2.5 border-b border-rule">
                <span className="font-display font-bold text-3xl sm:text-4xl leading-none w-12">{String(week.weekNumber).padStart(2, '0')}</span>
                <span className="flex-1 min-w-0 text-xs text-pencil">
                    <span className="block font-data">{format(week.start, 'MMM d')} – {format(week.end, 'MMM d')}</span>
                    <span>{week.weeksToGo} weeks to go · <span className="text-ink font-semibold">{week.quality} quality {week.quality === 1 ? 'session' : 'sessions'}</span></span>
                </span>
                {isCurrent && <span className="text-xs font-bold text-marker border-l border-marker/50 pl-2">This week</span>}
                <span className={clsx('flex-none border px-2 py-1 font-data font-bold text-xs -rotate-2', isCurrent ? 'border-marker text-marker' : 'border-ink')}>{week.volume}</span>
            </div>
            {week.days.map((day) => (
                <DayRow key={day.label} day={day} expanded={openToday && day.isToday} done={doneToday && day.isToday} />
            ))}
        </section>
    );
}

function CollapsedWeek({ week }: { week: FixtureWeek }) {
    return (
        <button type="button" onClick={() => scrollToId(WEEK_ID(week.weekNumber))} className="w-full scroll-mt-28 bg-card border border-rule px-3 sm:px-5 py-3 flex items-center gap-3 text-left hover:border-pencil/60 min-h-[56px]" id={WEEK_ID(week.weekNumber)} aria-label={`Week ${week.weekNumber} summary — activate to jump to its sheet below`}>
            <span className="font-display font-bold text-2xl w-12">{String(week.weekNumber).padStart(2, '0')}</span>
            <span className="flex-1 min-w-0 text-xs text-pencil">
                <span className="block font-data">{format(week.start, 'MMM d')} – {format(week.end, 'MMM d')} · {week.weeksToGo} weeks to go</span>
                <span className="block">{week.quality} quality {week.quality === 1 ? 'session' : 'sessions'}</span>
            </span>
            <span className="font-data font-bold text-xs border border-rule px-2 py-1">{week.volume}</span>
            <span aria-hidden="true" className="text-pencil text-xs">▸</span>
        </button>
    );
}

function PaceReference({ defaultOpen = false }: { defaultOpen?: boolean }) {
    const zones: Array<Array<keyof NonNullable<typeof PACES>>> = [['VO2 Max'], ['Lactate Threshold'], ['Marathon'], ['Long Run'], ['General Aerobic'], ['Recovery']];
    const rows = zones.map((z) => z[0]);
    return (
        <details open={defaultOpen} className="bg-card border border-rule shadow-sm">
            <summary className="px-4 sm:px-5 py-3 cursor-pointer font-display font-semibold text-xl min-h-[52px] flex items-center">Training paces <span className="text-xs font-sans font-normal text-pencil ml-3">reference · based on your 45:00 10K</span></summary>
            <div className="border-t border-rule divide-y divide-rule">
                {rows.map((zone) => (
                    <div key={zone} className="flex items-center gap-3 px-4 sm:px-5 py-2.5">
                        <span className="h-2.5 w-2.5 rounded-full flex-none" style={{ backgroundColor: zoneColor(zone) ?? 'var(--ink)' }} aria-hidden="true" />
                        <span className="font-bold text-sm w-44 flex-none truncate">{zone}</span>
                        <span className="flex-1 hidden md:block h-2.5 bg-paper border border-rule" aria-hidden="true"><span className="block h-full bg-ink" style={{ width: zone === 'VO2 Max' ? '100%' : zone === 'Lactate Threshold' ? '88%' : zone === 'Marathon' ? '80%' : zone === 'Long Run' ? '68%' : zone === 'General Aerobic' ? '60%' : '48%' }} /></span>
                        <span className="font-data font-bold text-sm ml-auto">{paceText(PACES, zone, 'mi')}</span>
                    </div>
                ))}
            </div>
            <p className="px-4 sm:px-5 py-2 text-xs text-pencil border-t border-rule">Track splits at VO2 pace: 400m 1:44 · 600m 2:36 · 800m 3:28 · 1000m 4:20 · 1200m 5:12</p>
        </details>
    );
}

function useFixture() {
    return useMemo(() => buildFixtureWeeks(), []);
}

// ── Variant A: the bib IS today's workout card ──────────────────────────────
export const TodayVariantA = () => {
    const { weeks, daysToRace } = useFixture();
    const [done, setDone] = useState(false);
    const current = weeks[1];
    const today = current.days.find((d) => d.isToday) ?? current.days[2];
    return (
        <div className="space-y-4">
            <section className="bg-card border border-rule shadow-sm overflow-hidden" aria-label="Today">
                <div className="h-1.5 bg-marker" aria-hidden="true" />
                <div className="px-4 sm:px-8 py-5 grid sm:grid-cols-[auto_1fr_auto] gap-5 items-end">
                    <div>
                        <p className="text-xs font-bold text-pencil">Days to race</p>
                        <p className="font-display font-bold text-7xl leading-none tabular-nums">{daysToRace}</p>
                        <p className="font-data text-xs text-pencil mt-1">Sun, Apr 18, 2027</p>
                    </div>
                    <div className="min-w-0 border-l-0 sm:border-l sm:border-rule sm:pl-6">
                        <p className="text-xs font-bold text-marker">Today · {format(today.date, 'EEEE, MMM d')} · Week 7 of 18</p>
                        <p className="font-display font-bold text-4xl sm:text-5xl leading-none mt-1">{today.title}</p>
                        <p className="text-sm text-pencil mt-2 max-w-[55ch]">{done ? 'Logged as completed — nice work. The week sheet below shows the strike-through.' : today.detail}</p>
                        <div className="flex flex-wrap gap-2 mt-3">
                            <span className="font-data font-bold text-sm border border-rule bg-paper px-3 py-1.5">{today.distance}</span>
                            <span className="font-data font-bold text-sm border border-rule bg-paper px-3 py-1.5">{paceText(PACES, today.zone, 'mi')}</span>
                            <span className="text-xs font-bold border border-rule px-3 py-2 flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: zoneColor(today.zone) ?? 'var(--ink)' }} aria-hidden="true" />{today.zone}</span>
                        </div>
                    </div>
                    <div className="flex sm:flex-col gap-2">
                        <button type="button" onClick={() => setDone((v) => !v)} aria-pressed={done} className={clsx('px-4 py-2.5 text-sm font-bold min-h-[44px] border', done ? 'bg-ink text-paper border-ink' : 'bg-marker text-paper border-marker hover:bg-marker/90')}>
                            {done ? '✓ Done today' : 'Mark today done'}
                        </button>
                        <button type="button" onClick={() => scrollToId(WEEK_ID(7))} className="px-4 py-2.5 text-sm font-bold min-h-[44px] border border-ink hover:bg-ink/[0.03]">Open this week ↓</button>
                    </div>
                </div>
                <div className="pace-perf h-3 border-t border-rule bg-paper" aria-hidden="true" />
                <div className="px-4 sm:px-8 py-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-pencil">
                    <span>LT <span className="font-data font-bold text-ink">{paceText(PACES, 'Lactate Threshold', 'mi')}</span></span>
                    <span>VO₂ <span className="font-data font-bold text-ink">{paceText(PACES, 'VO2 Max', 'mi')}</span></span>
                    <span>Marathon <span className="font-data font-bold text-ink">{paceText(PACES, 'Marathon', 'mi')}</span></span>
                    <span>Recovery <span className="font-data font-bold text-ink">{paceText(PACES, 'Recovery', 'mi')}</span></span>
                </div>
            </section>
            <div className="space-y-3">
                <CollapsedWeek week={weeks[0]} />
                <WeekSheet week={current} openToday doneToday={done} />
                <CollapsedWeek week={weeks[2]} />
            </div>
            <PaceReference />
            <p className="text-xs text-pencil">Reference material moved below the weeks that matter this morning.</p>
        </div>
    );
};

// ── Variant B: current week sheet first, countdown as one line ─────────────
export const TodayVariantB = () => {
    const { weeks, daysToRace } = useFixture();
    return (
        <div className="space-y-4">
            <p className="flex flex-wrap items-baseline gap-x-3 text-sm">
                <span className="font-display font-bold text-3xl tabular-nums">{daysToRace} days to race</span>
                <span className="font-data text-xs text-pencil">Sun, Apr 18, 2027 · Pfitzinger/Douglas 18-wk · peak 56 mi</span>
                <span className="ml-auto flex gap-4 text-xs">
                    <button type="button" className="underline underline-offset-4 font-semibold text-pencil hover:text-marker min-h-[36px]">Export .ics</button>
                    <button type="button" className="underline underline-offset-4 font-semibold text-pencil hover:text-marker min-h-[36px]">Copy link</button>
                </span>
            </p>
            <WeekSheet week={weeks[1]} openToday />
            <div className="space-y-3">
                <CollapsedWeek week={weeks[0]} />
                <CollapsedWeek week={weeks[2]} />
            </div>
            <div className="grid lg:grid-cols-2 gap-4 items-start">
                <PaceReference defaultOpen />
                <section className="bg-card border border-rule p-4 sm:p-5" aria-label="Weekly volume summary">
                    <h3 className="font-display font-semibold text-xl">Weekly volume</h3>
                    <p className="text-xs text-pencil mt-0.5">Bars scale to the peak week (56 mi). Tap a week above to jump to its sheet.</p>
                    <div className="mt-3 space-y-2">
                        {[['W5', 45, 38], ['W6', 42, 38], ['W7', 45, 30], ['W8', 48, 38], ['W12 peak', 56, 56]].map(([label, vol, w]) => (
                            <div key={label as string} className="flex items-center gap-2 text-xs">
                                <span className="font-data w-16 flex-none text-pencil">{label}</span>
                                <span className="flex-1 h-3 bg-paper border border-rule" aria-hidden="true"><span className="block h-full bg-ink/70" style={{ width: `${Math.round(((w as number) / 56) * 100)}%` }} /></span>
                                <span className="font-data font-bold w-14 text-right">{vol} mi</span>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
            <p className="text-xs text-pencil">The week you are living in is the hero. Everything else is a footnote with a border.</p>
        </div>
    );
};

// ── Variant C: sticky week strip + next-up horizon ──────────────────────────
export const TodayVariantC = () => {
    const { weeks } = useFixture();
    const all = weeks[1].days;
    const todayIdx = all.findIndex((d) => d.isToday);
    const nextUp = all.slice(todayIdx, todayIdx + 3);
    const tickWeeks = Array.from({ length: 18 }, (_, i) => i + 1);
    return (
        <div className="space-y-4">
            <div className="sticky top-16 z-30 bg-paper/95 backdrop-blur border border-rule px-2 py-2 flex items-center gap-1 overflow-x-auto" role="navigation" aria-label="Jump to week (prototype fixture)">
                <span className="text-xs font-bold text-pencil px-2 flex-none">74 days</span>
                {tickWeeks.map((n) => {
                    const fixture = weeks.find((w) => w.weekNumber === n);
                    const current = n === 7;
                    return (
                        <button key={n} type="button" disabled={!fixture} onClick={() => fixture && scrollToId(WEEK_ID(n))}
                            aria-current={current ? 'true' : undefined}
                            className={clsx('font-data text-xs font-bold px-2 py-1.5 min-w-[36px] min-h-[36px] flex-none border', current ? 'bg-marker text-paper border-marker' : fixture ? 'border-rule bg-card hover:border-pencil' : 'border-transparent text-pencil/50')}>
                            W{n}
                        </button>
                    );
                })}
                <span className="text-[11px] text-pencil px-2 flex-none hidden sm:block">fixture weeks: 6–8</span>
            </div>
            <section aria-label="Next up">
                <h3 className="font-display font-bold text-2xl">Next up <span className="text-sm font-sans font-normal text-pencil">— the next three days, no scrolling required</span></h3>
                <div className="grid sm:grid-cols-3 gap-3 mt-3">
                    {nextUp.map((day, i) => (
                        <article key={day.label} className={clsx('bg-card border p-4', i === 0 ? 'border-2 border-ink shadow-sm' : 'border-rule')}>
                            <p className="text-xs font-bold text-pencil">{i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : format(day.date, 'EEEE')} · <span className="font-data">{format(day.date, 'MMM d')}</span></p>
                            <p className="font-display font-bold text-3xl leading-tight mt-1">{day.title}</p>
                            <p className="text-xs text-pencil mt-1 line-clamp-2">{day.detail || 'Rest — protect the next quality day.'}</p>
                            <div className="flex items-center gap-2 mt-3">
                                <span className="font-data font-bold text-sm">{day.distance}</span>
                                {!day.isRest && <span className="font-data text-xs border border-rule bg-paper px-2 py-1">{paceText(PACES, day.zone, 'mi')}</span>}
                                <span className="h-2 w-2 rounded-full ml-auto" style={{ backgroundColor: zoneColor(day.zone) ?? 'var(--pencil)' }} aria-hidden="true" />
                            </div>
                            {i === 0 && <button type="button" onClick={() => scrollToId(WEEK_ID(7))} className="mt-3 text-xs font-bold underline underline-offset-4 min-h-[36px]">See full week ↓</button>}
                        </article>
                    ))}
                </div>
            </section>
            <div className="space-y-3">
                <CollapsedWeek week={weeks[0]} />
                <WeekSheet week={weeks[1]} openToday />
                <CollapsedWeek week={weeks[2]} />
            </div>
            <PaceReference />
        </div>
    );
};
