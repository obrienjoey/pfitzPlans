# Pfitz Plans

A training schedule builder and pace calculator for Pete Pfitzinger's marathon and road-racing plans.

## Language

**Plan**:
A canonical training template loaded from YAML (such as 18/55 or 12/70) describing relative weeks and workouts without calendar dates.
_Avoid_: schedule, program, template

**Schedule**:
A Plan instantiated onto calendar dates backwards from a runner's Race Date, supporting workout reorders within and across weeks.
_Avoid_: plan, calendar, rendered plan

**Schedule Fingerprint**:
The `(planId, raceDateKey)` value pair proving a persisted Schedule still matches the runner's current Plan and Race Date.
_Avoid_: cache key, schedule hash

**Workout Log**:
The runner's per-slot completion state (`completed`, `modified`, `skipped`, or `none`) recorded against a Schedule.
_Avoid_: actuals, tracking, progress

**Logged Volume**:
Weekly distance derived from workouts marked `completed` or `modified` in the Workout Log, using the same rounding and display units as planned totals.
_Avoid_: actual volume, completed mileage
