/**
 * PROTOTYPE 3 of 3 — Red discipline. THROWAWAY.
 * Question: If red only means act / today / warning, can selection, peak, and
 * quality still be read at a glance?
 * A = ink carries the states, red stays the coach’s pen · B = label-first,
 * red = trouble only · C = coach’s marginalia on one week sheet.
 * Same specimen content in each system so the comparison is honest.
 * Delete this file to discard.
 */
import { useState } from 'react';
import clsx from 'clsx';
import { zoneColor } from '../lib/zoneColors';

const HATCH = 'repeating-linear-gradient(45deg, rgb(var(--ink)) 0 3px, transparent 3px 6px)';
const SEP = { borderRight: '1px solid rgb(var(--paper))' } as const;

function VolumeBars({ mode }: { mode: 'A' | 'B' | 'C' }) {
    const rows = [
        { w: 'W11', vol: 52, easy: 26, long: 18, qual: 8, tag: '' },
        { w: 'W12', vol: 56, easy: 27, long: 20, qual: 9, tag: 'peak' },
        { w: 'W17', vol: 33, easy: 15, long: 13, qual: 5, tag: 'taper' },
        { w: 'W18', vol: 45, easy: 0, long: 26, qual: 19, tag: 'race week' },
    ];
    return (
        <div className="space-y-2">
            {rows.map((r) => (
                <div key={r.w} className="flex items-center gap-2 text-xs">
                    <span className="font-data w-9 flex-none text-pencil">{r.w}</span>
                    <span className="flex-1 flex h-3.5 border border-rule bg-paper overflow-hidden" aria-hidden="true">
                        <span style={{ width: `${(r.easy / r.vol) * 100}%`, backgroundColor: 'rgb(var(--pencil) / 0.35)', ...SEP }} />
                        <span style={{ width: `${(r.long / r.vol) * 100}%`, backgroundColor: mode === 'C' ? 'rgb(var(--pencil) / 0.7)' : 'rgb(var(--ink) / 0.85)', ...SEP }} />
                        <span style={{ width: `${(r.qual / r.vol) * 100}%`, background: mode === 'A' ? HATCH : mode === 'B' ? 'rgb(var(--ink))' : 'repeating-linear-gradient(45deg, rgb(var(--pencil) / 0.9) 0 2px, transparent 2px 5px)' }} />
                    </span>
                    <span className="font-data font-bold w-14 text-right">{r.vol} mi</span>
                    {mode === 'B' && r.tag && <span className="w-20 flex-none font-bold text-[11px] border border-ink px-1.5 py-0.5 text-center">{r.tag}</span>}
                    {mode === 'A' && r.tag === 'peak' && <span className="w-20 flex-none font-bold text-[11px] bg-ink text-paper px-1.5 py-0.5 text-center -rotate-2">PEAK</span>}
                    {mode === 'A' && r.tag && r.tag !== 'peak' && <span className="w-20 flex-none text-pencil">{r.tag}</span>}
                    {mode === 'C' && r.tag === 'peak' && <span className="w-20 flex-none italic text-marker font-bold">← peak!</span>}
                    {mode === 'C' && r.tag && r.tag !== 'peak' && <span className="w-20 flex-none text-pencil">{r.tag}</span>}
                    {mode === 'B' && !r.tag && <span className="w-20 flex-none" />}
                    {mode !== 'B' && !r.tag && <span className="w-20 flex-none" />}
                </div>
            ))}
            <p className="text-[11px] text-pencil">Legend — light: aerobic · dark: long run · {mode === 'A' ? 'hatched: quality' : mode === 'B' ? 'solid ink with label: quality' : 'fine hatch: quality'}.</p>
        </div>
    );
}

function PaceRows({ mode }: { mode: 'A' | 'B' | 'C' }) {
    const rows = [
        { zone: 'VO2 Max', pace: '6:58 /mi', w: 100 },
        { zone: 'Lactate Threshold', pace: '7:31 – 7:39 /mi', w: 88 },
        { zone: 'Recovery', pace: '> 10:02 /mi', w: 48 },
    ];
    return (
        <div className="divide-y divide-rule border border-rule">
            {rows.map((r) => (
                <div key={r.zone} className="flex items-center gap-3 px-3 py-2.5">
                    <span className="h-2.5 w-2.5 rounded-full flex-none" style={{ backgroundColor: zoneColor(r.zone) ?? 'var(--ink)' }} aria-hidden="true" />
                    <span className="font-bold text-sm w-40 flex-none truncate">{r.zone}</span>
                    {mode === 'C'
                        ? <span className="flex-1 min-w-0 text-xs text-pencil hidden md:block truncate">pace lives in the workout row</span>
                        : <span className="flex-1 h-3 bg-paper border border-rule" aria-hidden="true"><span className="block h-full bg-ink" style={{ width: `${r.w}%` }} /></span>}
                    <span className="font-data font-bold text-sm ml-auto whitespace-nowrap">{r.pace}</span>
                </div>
            ))}
        </div>
    );
}

// ── Variant A: ink carries states; red = build / today / warning only ──────
export const RedVariantA = () => {
    const [picked, setPicked] = useState(true);
    return (
        <div className="space-y-5">
            <p className="text-sm text-pencil max-w-[70ch]">Selection is an ink tab and a filled check. Peak is an ink stamp. Quality is hatched ink. Red appears exactly three times on this page: the Build button, today’s pen circle, and the warning rule.</p>
            <div className="grid md:grid-cols-2 gap-4 items-start">
                <section className="bg-card border border-rule p-4" aria-label="Plan selection specimen">
                    <p className="text-xs font-bold text-pencil">Plan picker</p>
                    <button type="button" onClick={() => setPicked((v) => !v)} aria-pressed={picked}
                        className={clsx('mt-2 w-full text-left border p-4 min-h-[64px] transition-colors', picked ? 'border-ink shadow-[inset_4px_0_0_rgb(var(--ink))]' : 'border-rule hover:border-pencil')}>
                        <span className="flex items-center gap-2">
                            <span className={clsx('w-5 h-5 flex-none flex items-center justify-center text-xs font-bold border', picked ? 'bg-ink text-paper border-ink' : 'border-pencil/50 text-transparent')}>✓</span>
                            <span className="font-display font-bold text-2xl">18 weeks · up to 55 mi</span>
                        </span>
                        <span className="block font-data text-xs text-pencil mt-1">18 weeks · starts 34 mi/wk · peaks 55 mi/wk</span>
                        {picked && <span className="block text-xs font-bold mt-1">Selected — tap to unpick (prototype toggle)</span>}
                    </button>
                    <button type="button" className="mt-3 w-full py-3 bg-marker text-paper font-bold text-sm min-h-[48px] hover:bg-marker/90">Build my schedule</button>
                    <p className="mt-3 text-xs font-semibold border-l-[3px] border-marker pl-2">Warning in red: “This plan starts 9 mi/wk above your base.” Red means pay attention.</p>
                </section>
                <section className="bg-card border border-rule p-4" aria-label="Week and pace specimen">
                    <p className="text-xs font-bold text-pencil">Week 07 · This week</p>
                    <div className="flex items-center gap-3 mt-2 px-2 py-2 shadow-[inset_3px_0_0_rgb(var(--marker))] bg-marker/[0.04]">
                        <span className="relative font-data text-xs px-1.5 py-0.5">
                            <span aria-hidden="true" className="pen-circle pointer-events-none absolute inset-0 -m-0.5" />
                            <strong className="text-marker">Tue 9</strong>
                        </span>
                        <span className="font-bold text-sm">LT</span>
                        <span className="font-data text-sm ml-auto">8–9 mi</span>
                    </div>
                    <div className="mt-4"><VolumeBars mode="A" /></div>
                    <div className="mt-4"><PaceRows mode="A" /></div>
                </section>
            </div>
        </div>
    );
};

// ── Variant B: words first; red reserved strictly for trouble ──────────────
export const RedVariantB = () => {
    const [picked, setPicked] = useState(true);
    return (
        <div className="space-y-5">
            <p className="text-sm text-pencil max-w-[70ch]">No colour-coding for state at all. Selected, peak, taper, and quality are carried by labels, weight, and pattern. Red is saved for the one thing that can go wrong — and the focus ring.</p>
            <div className="grid md:grid-cols-2 gap-4 items-start">
                <section className="bg-card border border-rule p-4" aria-label="Plan selection specimen">
                    <p className="text-xs font-bold text-pencil">Plan picker</p>
                    <button type="button" onClick={() => setPicked((v) => !v)} aria-pressed={picked}
                        className={clsx('mt-2 w-full text-left border-2 p-4 min-h-[64px]', picked ? 'border-ink bg-ink/[0.03]' : 'border-rule hover:border-pencil')}>
                        <span className="flex items-center gap-2 flex-wrap">
                            <span className="font-display font-bold text-2xl">18 weeks · up to 55 mi</span>
                            {picked && <span className="text-xs font-bold bg-ink text-paper px-2 py-1">Selected</span>}
                        </span>
                        <span className="block font-data text-xs text-pencil mt-1">18 weeks · starts 34 mi/wk · peaks 55 mi/wk</span>
                    </button>
                    <button type="button" className="mt-3 w-full py-3 bg-ink text-paper font-bold text-sm min-h-[48px] hover:bg-ink/90">Build my schedule</button>
                    <p className="mt-3 text-xs font-semibold border-2 border-dashed border-marker px-2 py-1.5">Needs attention: “This plan starts 9 mi/wk above your base.” The only red on the page, on purpose.</p>
                </section>
                <section className="bg-card border border-rule p-4" aria-label="Week and pace specimen">
                    <p className="text-xs font-bold text-pencil">Week 07 <span className="font-bold text-ink bg-paper border border-ink px-1.5 py-0.5 ml-1">This week</span></p>
                    <div className="flex items-center gap-3 mt-2 px-2 py-2 border-2 border-ink">
                        <span className="font-data text-xs font-bold">Tue 9</span>
                        <span className="text-xs font-bold bg-ink text-paper px-1.5 py-0.5">Today</span>
                        <span className="font-bold text-sm">LT</span>
                        <span className="font-data text-sm ml-auto">8–9 mi</span>
                    </div>
                    <div className="mt-4"><VolumeBars mode="B" /></div>
                    <div className="mt-4"><PaceRows mode="B" /></div>
                </section>
            </div>
        </div>
    );
};

// ── Variant C: one week sheet, coach’s red marginalia over monochrome ──────
export const RedVariantC = () => {
    const [circled, setCircled] = useState(true);
    const days = [
        { d: 'Mon 8', t: 'Rest or cross-train', dist: '—', zone: 'Recovery', rest: true },
        { d: 'Tue 9', t: 'LT — 20–25 min at LT pace', dist: '8–9 mi', zone: 'Lactate Threshold', today: true },
        { d: 'Wed 10', t: 'Recovery', dist: '4–5 mi', zone: 'Recovery' },
        { d: 'Thu 11', t: 'Gen-aerobic', dist: '8–10 mi', zone: 'General Aerobic' },
        { d: 'Fri 12', t: 'Rest or cross-train', dist: '—', zone: 'Recovery', rest: true },
        { d: 'Sat 13', t: 'Recovery', dist: '4–5 mi', zone: 'Recovery' },
        { d: 'Sun 14', t: 'Med-long run', dist: '11–12 mi', zone: 'Long Run' },
    ];
    return (
        <div className="space-y-5">
            <p className="text-sm text-pencil max-w-[70ch]">Everything is pencil and ink. The coach’s red pen is used the way coaches actually use it: one circle around today, one scribble under the peak number. Zone dots keep their colours — they are information, not decoration.</p>
            <div className="grid lg:grid-cols-[1.3fr_1fr] gap-4 items-start">
                <section className="bg-card border border-rule" aria-label="Annotated week sheet">
                    <div className="flex items-center gap-3 px-4 py-3 border-b border-rule">
                        <span className="font-display font-bold text-4xl leading-none">07</span>
                        <span className="text-xs text-pencil"><span className="block font-data">Dec 14 – Dec 20</span>11 weeks to go · 1 quality session</span>
                        <span className="ml-auto font-data font-bold text-sm border border-ink px-2 py-1 -rotate-2">42–48 mi</span>
                    </div>
                    {days.map((day) => (
                        <div key={day.d} className="flex items-center gap-3 px-4 py-2.5 border-b border-rule last:border-b-0 min-h-[48px]">
                            <span className="relative font-data text-xs w-16 flex-none px-1 py-0.5">
                                {day.today && circled && <span aria-hidden="true" className="pen-circle pointer-events-none absolute inset-0 -m-1" />}
                                <span className={day.today ? 'font-bold text-marker' : 'text-pencil'}>{day.d}</span>
                            </span>
                            <span className={clsx('h-2 w-2 rounded-full flex-none', day.rest && 'opacity-30')} style={{ backgroundColor: zoneColor(day.zone) ?? 'var(--pencil)' }} aria-hidden="true" />
                            <span className={clsx('text-sm flex-1 min-w-0', day.rest && 'italic text-pencil')}>{day.t}</span>
                            {day.today && <span className="text-xs font-bold text-marker flex-none">today’s the one</span>}
                            <span className="font-data font-bold text-sm">{day.dist}</span>
                        </div>
                    ))}
                    <div className="px-4 py-2 flex items-center gap-3">
                        <button type="button" onClick={() => setCircled((v) => !v)} aria-pressed={circled} className="text-xs font-bold underline underline-offset-4 min-h-[36px]">Toggle the coach’s circle (prototype)</button>
                        <span className="text-xs text-pencil">Selected plan elsewhere on the page = <span className="font-bold text-ink underline decoration-2 underline-offset-4">double-underlined</span>, never red.</span>
                    </div>
                </section>
                <section className="bg-card border border-rule p-4" aria-label="Volume and paces specimen">
                    <VolumeBars mode="C" />
                    <div className="mt-4"><PaceRows mode="C" /></div>
                    <p className="mt-4 text-xs font-semibold border-l-[3px] border-marker pl-2">The peak gets a handwritten “peak ←” because a human made a judgement. Everything a machine knows is printed in ink.</p>
                </section>
            </div>
        </div>
    );
};
