/**
 * PROTOTYPE HOST — throwaway, dev-only (gated in App.tsx).
 * Three SEPARATE questions, never combined on one screen:
 *   ?proto=landing  ?proto=today  ?proto=red     each with ?variant=A|B|C
 * Mounted inside the real app shell (real header, real plan catalogue data)
 * so variants butt up against the product instead of floating in a vacuum.
 * Delete src/prototypes/ + the App.tsx branch to discard. See PROTOTYPE.md.
 */
import type { ComponentType } from 'react';
import { LandingVariantA, LandingVariantB, LandingVariantC } from './proto1-landing';
import { TodayVariantA, TodayVariantB, TodayVariantC } from './proto2-today';
import { RedVariantA, RedVariantB, RedVariantC } from './proto3-red';
import { PrototypeSwitcher } from './PrototypeSwitcher';
import { PROTO_META, type ProtoKey, type VariantKey } from './protoMeta';

const VARIANTS: Record<ProtoKey, Record<VariantKey, ComponentType>> = {
    landing: { A: LandingVariantA, B: LandingVariantB, C: LandingVariantC },
    today: { A: TodayVariantA, B: TodayVariantB, C: TodayVariantC },
    red: { A: RedVariantA, B: RedVariantB, C: RedVariantC },
};

export const Prototypes = ({ proto, variant }: { proto: ProtoKey; variant: VariantKey }) => {
    const Active = VARIANTS[proto][variant];
    return (
        <div className="pb-28">
            <div className="border-2 border-dashed border-ink/50 bg-card px-4 py-3 mb-6 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <p className="font-display font-bold text-lg leading-none">Prototype — not production</p>
                <p className="text-xs text-pencil max-w-[80ch]">{PROTO_META[proto].question}</p>
                <p className="font-data text-xs text-pencil ml-auto">?proto={proto}&amp;variant={variant} · {PROTO_META[proto].variants[variant]}</p>
            </div>
            <Active />
            <PrototypeSwitcher proto={proto} variant={variant} />
        </div>
    );
};
