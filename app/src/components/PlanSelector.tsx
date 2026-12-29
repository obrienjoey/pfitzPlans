import { useState } from 'react';
import type { PlanInfo } from '../types';
import { usePlanStore } from '../store/usePlanStore';
import { planFitsBase, structuredMeta, formatPlanShortName } from '../lib/planCatalog';
import clsx from 'clsx';

/** Plan descriptions arrive as '"Title" from "Book" by Author' — drop the quote marks. */
const cleanDescription = (text: string | undefined): string => text?.replace(/"/g, '') ?? '';

/** Strip the book citation prefix so only the runner-facing differentiator remains.
 *  "5K Schedule 1: ... by Pete D. Pfitzinger and Philip Latter. This schedule is for
 *   runners who ..." → "This schedule is for runners who ..." (initials-safe). */
const summarize = (text: string | undefined): string => {
    const clean = cleanDescription(text).trim();
    if (!clean) return '';
    // Prefer the base-fitness sentence — it differentiates plans, the citation doesn't.
    const sentences = clean.split(/(?<=\.)\s+/);
    const base = sentences.find(s => /this schedule is for runners who/i.test(s));
    if (base) {
        const t = base.trim();
        return t.length > 140 ? `${t.slice(0, 137).trim()}…` : t;
    }
    // No fitness sentence (e.g. marathon entries): fall back to the book source.
    const source = clean.match(/from\s+(.+?)\s+by\s+(.+?)\s*\.?\s*$/i);
    if (source) {
        const author = source[2].trim();
        return `From ${source[1]} — ${author}`;
    }
    const first = sentences[0]?.trim() ?? clean;
    return first.length > 140 ? `${first.slice(0, 137).trim()}…` : first;
};

const BASE_OPTIONS: Array<{ miLabel: string; kmLabel: string; value: number }> = [
    { miLabel: 'Under 20 mi/wk', kmLabel: 'Under 30 km/wk', value: 15 },
    { miLabel: '20s mi/wk', kmLabel: '30–50 km/wk', value: 25 },
    { miLabel: '30s mi/wk', kmLabel: '50–65 km/wk', value: 35 },
    { miLabel: '40s mi/wk', kmLabel: '65–80 km/wk', value: 45 },
    { miLabel: '50s mi/wk', kmLabel: '80–95 km/wk', value: 55 },
    { miLabel: '60+ mi/wk', kmLabel: '95+ km/wk', value: 65 },
];

interface PlanSelectorProps {
    selectedId: string;
    onSelect: (id: string) => void;
    /** Controlled base mileage (landing rail reads it for its fit warning);
     *  omit to keep the selector's own internal state. */
    baseMi?: number | null;
    onBaseMiChange?: (value: number | null) => void;
}

/**
 * The one plan chooser: a ruled-ledger list grouped by race distance.
 * Compact rows (not cards) so every plan's load can be scanned against the
 * runner's base without a page of boxes; selection is ink, never marker red
 * (red is reserved for the coach's-pen annotations — see index.css).
 */
export const PlanSelector = ({ selectedId, onSelect, baseMi: controlledBase, onBaseMiChange }: PlanSelectorProps) => {
    const availablePlans = usePlanStore((s) => s.availablePlans);
    const units = usePlanStore((s) => s.units);
    const [internalBase, setInternalBase] = useState<number | null>(null);
    const baseMi = controlledBase !== undefined ? controlledBase : internalBase;
    const setBaseMi = (next: number | null) => {
        if (onBaseMiChange) onBaseMiChange(next);
        else setInternalBase(next);
    };

    const groupedPlans = availablePlans.reduce((acc, plan) => {
        if (!acc[plan.type]) acc[plan.type] = [];
        acc[plan.type].push(plan);
        return acc;
    }, {} as Record<string, PlanInfo[]>);

    const typeOrder = ['5K', '10K', 'Half Marathon', 'Marathon'];
    const sortedEntries = Object.entries(groupedPlans).sort(
        ([a], [b]) => (typeOrder.indexOf(a) ?? 99) - (typeOrder.indexOf(b) ?? 99)
    );

    const hasStructuredMeta = availablePlans.some((p) => p.startingMi != null && p.peakMi != null);

    return (
        <div className="space-y-7 w-full">
            {hasStructuredMeta && (
                <div className="border border-rule bg-card px-4 py-4 sm:px-5">
                    <p id="plan-base-label" className="text-sm font-semibold text-ink">
                        Your current weekly mileage
                    </p>
                    <p className="text-xs text-pencil mt-0.5">
                        Optional. Plans that start at or below your base are marked “Fits your base”.
                    </p>
                    <div
                        role="group"
                        aria-labelledby="plan-base-label"
                        className="grid grid-cols-2 sm:grid-cols-3 border border-rule bg-paper mt-3"
                    >
                        {BASE_OPTIONS.map(({ miLabel, kmLabel, value }, idx) => (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={baseMi === value}
                                onClick={() => setBaseMi(baseMi === value ? null : value)}
                                className={clsx(
                                    'px-3 py-2 min-h-[44px] text-xs font-semibold transition-colors whitespace-nowrap',
                                    idx % 2 === 1 && 'border-l border-rule',
                                    idx >= 2 && 'border-t border-rule',
                                    idx % 3 === 0 ? 'sm:border-l-0' : 'sm:border-l sm:border-rule',
                                    idx < 3 ? 'sm:border-t-0' : 'sm:border-t sm:border-rule',
                                    baseMi === value
                                        ? 'bg-ink text-paper font-bold'
                                        : 'bg-paper text-pencil hover:bg-ink/[0.04] hover:text-ink'
                                )}
                            >
                                {units === 'km' ? kmLabel : miLabel}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {sortedEntries.map(([type, plans]) => (
                <section key={type} className="space-y-2">
                    <h3 className="font-display font-semibold text-xl text-ink">{type}</h3>
                    <div className="border border-rule bg-card divide-y divide-rule">
                        {plans.map(plan => {
                            const isSelected = selectedId === plan.id;
                            const fits = planFitsBase(plan, baseMi);
                            return (
                                <button
                                    key={plan.id}
                                    onClick={() => onSelect(plan.id)}
                                    aria-pressed={isSelected}
                                    aria-label={plan.name}
                                    data-testid={`plan-card-${plan.id}`}
                                    className={clsx(
                                        'w-full px-3 sm:px-4 py-2.5 min-h-[56px] flex items-center gap-3 text-left transition-colors',
                                        isSelected
                                            ? 'bg-ink/[0.04] shadow-[inset_3px_0_0_rgb(var(--ink))]'
                                            : 'hover:bg-ink/[0.02]'
                                    )}
                                >
                                    <span
                                        aria-hidden="true"
                                        className={clsx(
                                            'w-4 h-4 flex-none border flex items-center justify-center text-xs leading-none font-bold',
                                            isSelected ? 'bg-ink text-paper border-ink' : 'border-pencil/50 text-transparent'
                                        )}
                                    >
                                        ✓
                                    </span>
                                    <span className="flex-1 min-w-0">
                                        <span className="block font-display font-semibold text-xl leading-tight truncate">
                                            {formatPlanShortName(plan, units)}
                                        </span>
                                        <span className="block text-xs text-pencil mt-0.5">
                                            <span className="font-data">{structuredMeta(plan, units)}</span>
                                            <span className="hidden sm:inline"> · {summarize(plan.description)}</span>
                                        </span>
                                    </span>
                                    {fits && (
                                        <span className="flex-none text-xs font-bold text-ink underline decoration-double underline-offset-4">
                                            ✓ Fits your base
                                        </span>
                                    )}
                                    {isSelected && !fits && <span className="flex-none text-xs font-bold text-ink">Selected</span>}
                                </button>
                            );
                        })}
                    </div>
                </section>
            ))}
        </div>
    );
};
