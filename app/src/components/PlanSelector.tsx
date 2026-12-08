import { useState } from 'react';
import type { PlanInfo } from '../types';
import { usePlanStore } from '../store/usePlanStore';
import { planFitsBase, structuredMeta } from '../lib/planCatalog';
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

const BASE_OPTIONS: Array<{ label: string; value: number }> = [
    { label: 'Under 20', value: 15 },
    { label: '20s', value: 25 },
    { label: '30s', value: 35 },
    { label: '40s', value: 45 },
    { label: '50s', value: 55 },
    { label: '60+', value: 65 },
];

export const PlanSelector = ({ selectedId, onSelect }: { selectedId: string, onSelect: (id: string) => void }) => {
    const { availablePlans } = usePlanStore();
    const [baseMi, setBaseMi] = useState<number | null>(null);

    // Group by type
    const groupedPlans = availablePlans.reduce((acc, plan) => {
        if (!acc[plan.type]) acc[plan.type] = [];
        acc[plan.type].push(plan);
        return acc;
    }, {} as Record<string, PlanInfo[]>);

    // Order groups by race distance
    const typeOrder = ['5K', '10K', 'Half Marathon', 'Marathon'];
    const sortedEntries = Object.entries(groupedPlans).sort(
        ([a], [b]) => (typeOrder.indexOf(a) ?? 99) - (typeOrder.indexOf(b) ?? 99)
    );

    const hasStructuredMeta = availablePlans.some((p) => p.startingMi != null && p.peakMi != null);

    return (
        <div className="space-y-8 w-full mb-10">
            {hasStructuredMeta && (
                <div className="border border-rule bg-card px-4 py-4 sm:px-5">
                    <p id="plan-base-label" className="text-sm font-semibold text-ink">
                        Your current weekly mileage
                    </p>
                    <p className="text-xs text-pencil mt-0.5">
                        Optional — plans that start at or below your base are marked “Fits your base”.
                    </p>
                    <div role="group" aria-labelledby="plan-base-label" className="flex flex-wrap gap-2 mt-3">
                        {BASE_OPTIONS.map(({ label, value }) => (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={baseMi === value}
                                onClick={() => setBaseMi((prev) => (prev === value ? null : value))}
                                className={clsx(
                                    'px-3 py-2 min-h-[44px] text-xs font-bold border transition-colors',
                                    baseMi === value
                                        ? 'bg-ink text-paper border-ink'
                                        : 'bg-paper text-pencil border-rule hover:border-pencil hover:text-ink'
                                )}
                            >
                                {label} mi/wk
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {sortedEntries.map(([type, plans]) => (
                <section key={type} className="space-y-3">
                    <h3 className="font-display font-semibold text-2xl text-ink">{type}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                                        "p-4 sm:p-5 border text-left transition-colors group flex flex-col justify-between h-full min-h-[112px] bg-card",
                                        isSelected
                                            ? 'border-marker ring-1 ring-marker/40 shadow-[inset_3px_0_0_rgb(var(--marker))]'
                                            : 'border-rule hover:border-pencil/60'
                                    )}
                                >
                                    <div>
                                        <div className="flex items-baseline justify-between gap-2">
                                            <span className="font-display font-semibold text-xl leading-tight min-w-0">{plan.shortName ?? plan.name}</span>
                                            {isSelected && (
                                                <span aria-hidden="true" className="flex-shrink-0 text-marker text-sm font-bold">✓</span>
                                            )}
                                        </div>
                                        <p className="text-xs text-pencil mt-1 leading-relaxed line-clamp-2">
                                            {summarize(plan.description)}
                                        </p>
                                        {fits && (
                                            <p className="text-xs font-bold text-marker mt-2">✓ Fits your base</p>
                                        )}
                                    </div>
                                    <div className="text-xs font-semibold text-pencil mt-3">
                                        {structuredMeta(plan)}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </section>
            ))}
        </div>
    );
};
