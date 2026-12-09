/** PROTOTYPE metadata — throwaway. Kept out of component files for react-refresh lint. */
export type ProtoKey = 'landing' | 'today' | 'red';
export type VariantKey = 'A' | 'B' | 'C';

export const PROTO_META: Record<ProtoKey, { tab: string; question: string; variants: Record<VariantKey, string> }> = {
    landing: {
        tab: '1 · Landing',
        question: 'Can goal distance + selected plan + calibration + Build live in one decision block, without scrolling away and back?',
        variants: { A: 'Sticky decision rail', B: 'One-sheet stepper', C: 'Ledger + build rail' },
    },
    today: {
        tab: '2 · Today first',
        question: 'Does leading with today’s workout (linked to its week) beat leading with pace reference material?',
        variants: { A: 'Bib as action card', B: 'Week-first sheet', C: 'Horizon strip' },
    },
    red: {
        tab: '3 · Red discipline',
        question: 'If red only means act / today / warning, can selection, peak, and quality still be read at a glance?',
        variants: { A: 'Ink carries the states', B: 'Label-first, red = trouble only', C: 'Coach’s marginalia' },
    },
};

export const isProtoKey = (v: string | null): v is ProtoKey => v === 'landing' || v === 'today' || v === 'red';
