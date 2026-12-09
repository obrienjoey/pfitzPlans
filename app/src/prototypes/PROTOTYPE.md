# UI Prototypes — three quick wins, prototyped separately (THROWAWAY)

Branch: `prototype/three-quick-wins`. Dev-only: gated on `import.meta.env.DEV` in
`App.tsx`, and the floating switcher renders nothing in production builds.
State is local/memory only — no store writes, no persistence.

Run: `npm run dev` in `app/`, then open one of:

| URL | Question | Variants |
| --- | --- | --- |
| `?proto=landing` | Can goal distance + selected plan + calibration + Build live in one decision block? | A Sticky decision rail · B One-sheet stepper · C Ledger + build rail |
| `?proto=today` | Does leading with today’s workout beat leading with pace reference? | A Bib as action card · B Week-first sheet · C Horizon strip |
| `?proto=red` | If red only means act/today/warning, can selection, peak, quality still read clearly? | A Ink carries states · B Label-first, red = trouble · C Coach’s marginalia |

Flip variants with the floating bottom bar, `←`/`→` keys, or by editing
`?variant=A|B|C`. The three prototypes are never combined on one screen —
each change is judged in isolation, against the real header and real catalogue.

## Discard / fold in

- Discard: delete `app/src/prototypes/` and the `proto` branch in `App.tsx`.
- Fold in: rewrite the winning variant properly in the real components
  (`LandingHero`/`PlanSelector`, `RaceBibHeader`/`PlanViewer`, palette tokens)
  — do not promote prototype code as-is.
