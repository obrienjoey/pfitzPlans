# P0 redesign prototype — verdict pending

**Question:** What should the landing and plan pages look like once (a) landing
stops presenting preset data as the runner's own (store-default 10K/45:00,
computed-but-unset race date), (b) there's a single plan chooser instead of
three, and (c) a returning runner sees today/current week first instead of
action buttons + volume chart + open-by-default pace reference?

**How to run:** `npm run dev` in `app/`, then open the app with `?variant=`
appended (dev-only, gated on `import.meta.env.DEV` in `App.tsx` /
`PlanViewer.tsx`). Flip variants with the floating bottom bar or ←/→ keys.
State is in-memory until Build, which writes through to the real store so the
landing → plan loop is testable end to end.

## Variants

| Key | Name | Landing bet | Plan-page bet |
|---|---|---|---|
| A | Morning sheet | Sentence-case thesis; one calibration card (no plan `<select>` — cards below are the chooser); honest empty pace band; direct-typing time | Demoted text actions; TodayBand first; current week open, all others collapsed to one-line summaries; paces/volume as "Reference" after the schedule |
| B | Guided steps + tabs | Real sequence made explicit: 1 choose plan (cards first), 2 recent race, 3 sticky pace-band/build summary | Sticky week rail (jumps to week) + Schedule / Weekly volume / Training paces tabs |
| C | Race bib | The calibration form *is* a race bib (big date, editable fields, tear-off pace stub); plan chooser as distance tabs | Giant days-to-race bib header with today's workout; reference panels, then collapsed weeks |

Shared across all variants (the non-negotiable audit fixes, in `p0Shared.ts` /
`p0Bits.tsx`): result starts empty — nothing is calculated from a guess;
race date starts unset with the suggestion labelled as a suggestion;
time is typed directly (`48:30`) instead of a segmented popup;
Build states what's missing instead of being clickable into a fake plan.

## Known baseline artifacts (not part of the variants)

- The real Header still shows the store preset ("10K 45:00 · Set race date")
  during prototype landing — the header is unchanged baseline; fold-in must
  reconcile it (audit P2: chip should lead with race date/countdown).
- TodayBand's "Jump to current week" still renders pre-start (unchanged
  baseline component); variants A/C add a "plan starts …" line around it.
- WeekCard/DayCard internals (drag, logging, expanded docket) are production
  components reused as-is; the P1 row redesign is not prototyped here.

## Verdict (user, 2026-12-08)

**A landing + C plan.** "Morning sheet" landing (single plan chooser, honest
empty band, deferred race date) with the "Race bib" plan page (countdown bib
header, reference, then weeks). Folded into production on main as a rewrite —
honest empty result is now the store default (`raceInput: null`, no preset
reset on plan-type change), the segmented TimeInput popup is replaced by
direct typing in the shared calibration form, and PlanViewer's TodayBand +
always-expanded week list are replaced by `RaceBibHeader` + collapsed weeks.
This branch remains the primary source for all three variants; do not merge.
