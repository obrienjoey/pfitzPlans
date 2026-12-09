/**
 * PROTOTYPE SWITCHER — throwaway. Floating bar to flip variants / prototypes.
 * Hidden in production builds. Delete with the whole prototypes/ folder.
 */
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';

import { PROTO_META, type ProtoKey, type VariantKey } from './protoMeta';

interface Props {
    proto: ProtoKey;
    variant: VariantKey;
}

export const PrototypeSwitcher = ({ proto, variant }: Props) => {
    const [, setSearchParams] = useSearchParams();

    const go = (nextProto: ProtoKey, nextVariant: VariantKey) => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set('proto', nextProto);
            next.set('variant', nextVariant);
            return next;
        }, { replace: true });
    };

    const keys: VariantKey[] = ['A', 'B', 'C'];
    const idx = keys.indexOf(variant);
    const cycle = (dir: 1 | -1) => go(proto, keys[(idx + dir + keys.length) % keys.length]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const t = e.target as HTMLElement | null;
            if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
            if (e.key === 'ArrowRight') cycle(1);
            if (e.key === 'ArrowLeft') cycle(-1);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [proto, variant]);

    if (!import.meta.env.DEV) return null;

    return (
        <div
            className="fixed bottom-2 sm:bottom-4 left-1/2 -translate-x-1/2 z-[400] print:hidden w-max max-w-[calc(100vw-1rem)]"
            role="region"
            aria-label="Prototype switcher (not part of the design)"
        >
            <div className="flex items-center gap-0.5 sm:gap-1 bg-ink text-paper shadow-2xl border border-paper/30 px-1.5 py-1.5 sm:px-2 sm:py-2 flex-wrap justify-center">
                {(Object.keys(PROTO_META) as ProtoKey[]).map((k) => (
                    <button
                        key={k}
                        type="button"
                        onClick={() => go(k, variant)}
                        aria-pressed={k === proto}
                        className={clsx(
                            'px-1.5 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-bold min-h-[36px] whitespace-nowrap',
                            k === proto ? 'bg-paper text-ink' : 'text-paper/70 hover:text-paper',
                        )}
                    >
                        {PROTO_META[k].tab}
                    </button>
                ))}
                <span className="w-px h-6 bg-paper/30 mx-0.5 sm:mx-1" aria-hidden="true" />
                <button type="button" onClick={() => cycle(-1)} aria-label="Previous variant" className="px-2 py-1.5 text-sm font-bold min-h-[36px] hover:bg-paper/10">←</button>
                <span className="text-[11px] sm:text-xs font-bold whitespace-nowrap px-0.5 max-w-[132px] sm:max-w-none truncate">
                    {variant} — {PROTO_META[proto].variants[variant]}
                </span>
                <button type="button" onClick={() => cycle(1)} aria-label="Next variant" className="px-2 py-1.5 text-sm font-bold min-h-[36px] hover:bg-paper/10">→</button>
            </div>
            <p className="hidden sm:block text-center text-[11px] text-pencil mt-1 font-data">prototype · ?proto={proto}&amp;variant={variant} · ←/→ flips</p>
        </div>
    );
};
