/**
 * PROTOTYPE — throwaway UI answering the P0 redesign question from the
 * frontend-design audit: "What should the landing and plan pages look like
 * once landing stops presenting preset data as the runner's own, there's a
 * single plan chooser, and a returning runner sees today first?"
 *
 * Three variants on the existing route, switchable via `?variant=` and a
 * floating bottom bar (dev-only; mounted from App/PlanViewer only when
 * `import.meta.env.DEV` and the param is present):
 *
 *   A — Morning sheet   audit direction: today/current week first, reference last
 *   B — Guided steps     plan choice first; sticky week rail + Schedule/Volume/Paces tabs
 *   C — Race bib         calibration-as-bib landing; giant countdown bib plan header
 *
 * Mixing is expected ("A's plan page with C's bib landing"). Do not merge
 * this branch; fold the winner into production and capture variants here.
 */
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DndContext } from '@dnd-kit/core';
import { VariantALanding, VariantBLanding, VariantCLanding } from './landingVariants';
import { VariantAPlan, VariantBPlan, VariantCPlan, type ProtoPlanProps } from './planVariants';

const VARIANTS = [
    { key: 'A', name: 'Morning sheet' },
    { key: 'B', name: 'Guided steps + tabs' },
    { key: 'C', name: 'Race bib' },
] as const;

type Props = { mode: 'landing' } | { mode: 'plan'; planProps: ProtoPlanProps };

export const P0Prototype = (props: Props) => {
    const [searchParams, setSearchParams] = useSearchParams();

    let variant = (searchParams.get('variant') || 'A').toUpperCase();
    if (!VARIANTS.some((v) => v.key === variant)) variant = 'A';
    const idx = Math.max(0, VARIANTS.findIndex((v) => v.key === variant));
    const meta = VARIANTS[idx];

    const select = (key: string) => {
        const next = new URLSearchParams(searchParams);
        next.set('variant', key);
        setSearchParams(next, { replace: true });
    };
    const cycle = (dir: 1 | -1) =>
        select(VARIANTS[(idx + dir + VARIANTS.length) % VARIANTS.length].key);

    // ←/→ cycle variants unless the runner is typing in a field.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            const t = e.target as HTMLElement | null;
            if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
            cycle(e.key === 'ArrowRight' ? 1 : -1);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [idx, searchParams]);

    const body =
        props.mode === 'landing' ? (
            variant === 'A' ? <VariantALanding />
            : variant === 'B' ? <VariantBLanding />
            : <VariantCLanding />
        ) : variant === 'A' ? <VariantAPlan props={props.planProps} />
        : variant === 'B' ? <VariantBPlan props={props.planProps} />
        : <VariantCPlan props={props.planProps} />;

    return (
        <div className="pb-24">
            {props.mode === 'plan' ? <DndContext>{body}</DndContext> : body}

            {/* Floating prototype switcher — deliberately unlike the page. */}
            <div className="fixed bottom-4 inset-x-0 z-[400] flex justify-center pointer-events-none px-4">
                <div className="pointer-events-auto flex items-center gap-1 bg-ink text-paper shadow-2xl px-1.5 py-1.5 font-data text-xs">
                    <button
                        type="button"
                        onClick={() => cycle(-1)}
                        aria-label="Previous prototype variant"
                        className="w-9 h-9 flex items-center justify-center hover:bg-paper/15 text-base leading-none"
                    >
                        ←
                    </button>
                    <span className="px-2 whitespace-nowrap" aria-live="polite">
                        <strong>{meta.key}</strong> — {meta.name}
                        <span className="opacity-60"> · {props.mode === 'landing' ? 'landing' : 'plan'} prototype</span>
                    </span>
                    <button
                        type="button"
                        onClick={() => cycle(1)}
                        aria-label="Next prototype variant"
                        className="w-9 h-9 flex items-center justify-center hover:bg-paper/15 text-base leading-none"
                    >
                        →
                    </button>
                </div>
            </div>
        </div>
    );
};
