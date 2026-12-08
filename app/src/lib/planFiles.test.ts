import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import Ajv from 'ajv';
import type { Plan } from '../types';
import { getPaceZone } from './paceCalculator';
import schema from '../data/plan-schema.json';

const plansDir = path.resolve(import.meta.dirname, '../../public/plans');

const planFiles = fs
    .readdirSync(plansDir)
    .filter((f) => f.endsWith('.yaml'))
    .sort();

const loadPlans = (): Array<{ file: string; plan: Plan }> =>
    planFiles.map((file) => {
        const text = fs.readFileSync(path.join(plansDir, file), 'utf8');
        // Same loader settings as the runtime parser (parser.ts).
        return { file, plan: yaml.load(text, { schema: yaml.JSON_SCHEMA }) as Plan };
    });

describe('plan files', () => {
    const ajv = new Ajv();
    const validate = ajv.compile(schema);

    it('every plan file is schema-valid', () => {
        for (const { file, plan } of loadPlans()) {
            const valid = validate(plan);
            expect(valid, `${file}: ${ajv.errorsText(validate.errors)}`).toBe(true);
        }
    });

    it('workout titles never embed their instructions after " with "', () => {
        for (const { file, plan } of loadPlans()) {
            for (const week of plan.schedule) {
                for (const workout of week.workouts) {
                    expect(
                        workout.title.includes(' with '),
                        `${file}: move the detail into \`description\` instead of the title: "${workout.title}"`
                    ).toBe(false);
                }
            }
        }
    });

    // Structured catalog metadata is authored in each YAML (shortName /
    // startingMi / peakMi) and must agree with the actual schedule volumes,
    // so picker copy ("starts 30 · peaks 40") can never drift from the plan.
    it('every plan carries structured catalog metadata that matches its schedule', () => {
        const weekVolumes = (plan: Plan): number[] =>
            plan.schedule.map((week) =>
                week.workouts.reduce((sum, w) => {
                    if (!w.distance) return sum;
                    return sum + (Array.isArray(w.distance) ? (w.distance[0] + w.distance[1]) / 2 : w.distance);
                }, 0)
            );

        for (const { file, plan } of loadPlans()) {
            expect(plan.shortName, `${file}: missing shortName`).toBeTruthy();
            expect(typeof plan.startingMi, `${file}: missing startingMi`).toBe('number');
            expect(typeof plan.peakMi, `${file}: missing peakMi`).toBe('number');
            expect(plan.startingMi!, `${file}: startingMi must be <= peakMi`).toBeLessThanOrEqual(plan.peakMi!);

            const volumes = weekVolumes(plan);
            expect(Math.abs(plan.startingMi! - volumes[0]), `${file}: startingMi vs first week`).toBeLessThanOrEqual(3);
            expect(Math.abs(plan.peakMi! - Math.max(...volumes)), `${file}: peakMi vs peak week`).toBeLessThanOrEqual(5);
        }
    });

    // The runtime manifest and the bundled store fallback are both generated
    // from the YAML by scripts/generate-manifest.js. If someone edits a YAML
    // without re-running it, this fails instead of the UI silently serving
    // stale catalog data (the old hand-written registry drifted this way).
    it('generated catalogs (manifest + bundled fallback) match the YAML', () => {
        const bundled = JSON.parse(
            fs.readFileSync(path.resolve(import.meta.dirname, '../data/plans.json'), 'utf8')
        ) as Array<Record<string, unknown>>;
        const manifest = JSON.parse(
            fs.readFileSync(path.join(plansDir, 'manifest.json'), 'utf8')
        ) as Array<Record<string, unknown>>;

        expect(bundled).toEqual(manifest);
        expect(bundled).toHaveLength(planFiles.length);

        const byId = new Map(loadPlans().map(({ file, plan }) => [plan.id, { file, plan }]));
        for (const entry of bundled) {
            const found = byId.get(entry.id as string);
            expect(found, `catalog entry ${entry.id} has no YAML`).toBeTruthy();
            const { file, plan } = found!;
            expect(entry.name).toBe(plan.name);
            expect(entry.type).toBe(plan.type);
            expect(entry.weeks).toBe(plan.schedule.length);
            expect(entry.path).toBe(`plans/${file}`);
            expect(entry.shortName).toBe(plan.shortName);
            expect(entry.startingMi).toBe(plan.startingMi);
            expect(entry.peakMi).toBe(plan.peakMi);
        }
    });

    // Workouts that need a pace target carry an explicit `zone:` field.
    // Only rest days, tune-ups, goal races and dress rehearsals are exempt.
    it('every trainable workout has an explicit zone', () => {
        const EXEMPT = /rest|cross-train|tune-up|goal race|dress rehearsal/i;
        for (const { file, plan } of loadPlans()) {
            for (const week of plan.schedule) {
                for (const workout of week.workouts) {
                    if (EXEMPT.test(workout.title)) continue;
                    expect(
                        workout.zone,
                        `${file}: "${workout.title}" needs an explicit \`zone:\` (run scripts/backfill-zones.js --write)`
                    ).toBeTruthy();
                }
            }
        }
    });

    // The materialized `zone:` fields must agree with the getPaceZone()
    // title heuristic, so old clients and new plans resolve identically.
    it('explicit zones agree with the getPaceZone() fallback', () => {
        for (const { file, plan } of loadPlans()) {
            for (const week of plan.schedule) {
                for (const workout of week.workouts) {
                    if (!workout.zone) continue;
                    expect(
                        getPaceZone(workout.title, workout.tags),
                        `${file}: "${workout.title}" zones as ${workout.zone} but heuristic says ${getPaceZone(workout.title, workout.tags)}`
                    ).toBe(workout.zone);
                }
            }
        }
    });
});