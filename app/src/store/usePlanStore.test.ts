import { describe, it, expect, beforeEach } from 'vitest';
import {
    usePlanStore,
    migratePersistedState,
    selectValidSchedule,
    selectWorkoutStatus,
    selectWeeklyLoggedVolumes,
} from './usePlanStore';
import { calculateWeeklyVolume } from '../lib/calculator';
import type { Plan, RenderedPlan } from '../types';

describe('usePlanStore', () => {
    const mockPlan: RenderedPlan = {
        originalPlan: { id: 'test', name: 'Test Plan', type: 'Marathon', units: 'mi', schedule: [] },
        raceDate: new Date('2026-01-01'),
        startDate: new Date('2025-12-01'),
        fp: { planId: 'test', raceDateKey: '2026-01-01' },
        weeks: [
            {
                weekStart: new Date('2025-12-01'),
                weekEnd: new Date('2025-12-07'),
                weekNumber: 1,
                weeksToGoal: 4,
                originalWeek: { workouts: [] },
                workouts: [
                    { title: 'Run A', date: new Date('2025-12-01'), dayOfWeek: 1 },
                    { title: 'Run B', date: new Date('2025-12-02'), dayOfWeek: 2 }
                ]
            }
        ]
    };

    beforeEach(() => {
        localStorage.clear();
        usePlanStore.setState({
            currentSchedule: structuredClone(mockPlan),
            units: 'mi'
        });
    });

    it('swaps workouts between two days while preserving dates', () => {
        const { moveWorkout } = usePlanStore.getState();

        // Move from day 0 to day 1
        moveWorkout(0, 0, 0, 1);

        const state = usePlanStore.getState();
        const workouts = state.currentSchedule!.weeks[0].workouts;

        // Titles should be swapped
        expect(workouts[0].title).toBe('Run B');
        expect(workouts[1].title).toBe('Run A');

        // Dates should REMAIN the same
        expect(workouts[0].date.toISOString()).toBe(new Date('2025-12-01').toISOString());
        expect(workouts[1].date.toISOString()).toBe(new Date('2025-12-02').toISOString());
    });

    it('swaps explicit zone alongside the workout', () => {
        usePlanStore.setState({
            currentSchedule: {
                ...structuredClone(mockPlan),
                weeks: [{
                    weekStart: new Date('2025-12-01'),
                    weekEnd: new Date('2025-12-07'),
                    weekNumber: 1,
                    weeksToGoal: 4,
                    originalWeek: { workouts: [] },
                    workouts: [
                        { title: 'LT Run', zone: 'Lactate Threshold', date: new Date('2025-12-01'), dayOfWeek: 1 },
                        { title: 'Easy', zone: 'General Aerobic', date: new Date('2025-12-02'), dayOfWeek: 2 }
                    ]
                }]
            }
        });

        usePlanStore.getState().moveWorkout(0, 0, 0, 1);

        const workouts = usePlanStore.getState().currentSchedule!.weeks[0].workouts;
        expect(workouts[0].zone).toBe('General Aerobic');
        expect(workouts[1].zone).toBe('Lactate Threshold');
        // Calendar slots stay put
        expect(workouts[0].date.toISOString()).toBe(new Date('2025-12-01').toISOString());
    });

    it('keeps the entered race result untouched when the plan type changes', () => {
        const { setPlanId } = usePlanStore.getState();

        // Start with marathon plan selected and a result the runner entered
        usePlanStore.setState({ selectedPlanId: 'pfitz_18_55_4th', raceInput: { distance: 'Marathon', time: '3:30:00' } });

        // Switching race type (each direction) must not replace their result
        // with a per-type preset — presets presented guessed times as theirs.
        setPlanId('pfitz_half_12_63');
        expect(usePlanStore.getState().raceInput).toEqual({ distance: 'Marathon', time: '3:30:00' });
        expect(usePlanStore.getState().selectedPlanId).toBe('pfitz_half_12_63');

        setPlanId('frr_5k_01');
        expect(usePlanStore.getState().raceInput).toEqual({ distance: 'Marathon', time: '3:30:00' });
        expect(usePlanStore.getState().selectedPlanId).toBe('frr_5k_01');

        setPlanId('pfitz_18_70_4th');
        expect(usePlanStore.getState().raceInput).toEqual({ distance: 'Marathon', time: '3:30:00' });
        expect(usePlanStore.getState().selectedPlanId).toBe('pfitz_18_70_4th');
    });


    it('sets and reads workout completion status through the store seam', () => {
        const { setWorkoutStatus } = usePlanStore.getState();

        usePlanStore.setState({ workoutLogs: {} });
        expect(selectWorkoutStatus(0, 0)(usePlanStore.getState())).toBe('none');
        expect(selectWorkoutStatus(undefined, 0)(usePlanStore.getState())).toBe('none');
        expect(selectWorkoutStatus(-1, 0)(usePlanStore.getState())).toBe('none');

        setWorkoutStatus(0, 0, 'completed');
        expect(selectWorkoutStatus(0, 0)(usePlanStore.getState())).toBe('completed');

        setWorkoutStatus(0, 0, 'none');
        expect(selectWorkoutStatus(0, 0)(usePlanStore.getState())).toBe('none');
    });

    it('swaps workout completion status when moveWorkout is called', () => {
        const { setWorkoutStatus, moveWorkout } = usePlanStore.getState();

        usePlanStore.setState({ workoutLogs: {} });
        setWorkoutStatus(0, 0, 'completed');
        setWorkoutStatus(0, 1, 'skipped');

        moveWorkout(0, 0, 0, 1);

        expect(selectWorkoutStatus(0, 0)(usePlanStore.getState())).toBe('skipped');
        expect(selectWorkoutStatus(0, 1)(usePlanStore.getState())).toBe('completed');
    });

    it('clears schedule and completion marks when plan changes', () => {
        const { setWorkoutStatus, setPlanId } = usePlanStore.getState();
        usePlanStore.setState({ selectedPlanId: 'planA', workoutLogs: {} });
        setWorkoutStatus(0, 0, 'completed');

        setPlanId('planB');

        expect(usePlanStore.getState().currentSchedule).toBeNull();
        expect(selectWorkoutStatus(0, 0)(usePlanStore.getState())).toBe('none');
    });

    it('clears schedule and completion marks when race date changes', () => {
        const { setWorkoutStatus, setRaceDate } = usePlanStore.getState();
        usePlanStore.setState({ raceDate: new Date(2026, 5, 7), workoutLogs: {} });
        setWorkoutStatus(0, 0, 'completed');

        setRaceDate(new Date(2026, 7, 1));

        expect(usePlanStore.getState().currentSchedule).toBeNull();
        expect(selectWorkoutStatus(0, 0)(usePlanStore.getState())).toBe('none');
    });

    it('persists the schedule fingerprint alongside the saved schedule', () => {
        usePlanStore.setState({
            selectedPlanId: 'test',
            currentSchedule: { ...structuredClone(mockPlan), fp: { planId: 'test', raceDateKey: '2026-03-15' } }
        });

        const raw = JSON.parse(localStorage.getItem('plan-storage') || '{}');
        expect(raw.state.currentSchedule.fp).toEqual({ planId: 'test', raceDateKey: '2026-03-15' });
    });

    it('revives a saved schedule and keeps its fingerprint', async () => {
        usePlanStore.setState({ currentSchedule: null });

        localStorage.setItem('plan-storage', JSON.stringify({
            state: {
                selectedPlanId: 'test',
                currentSchedule: {
                    raceDate: '2026-01-01',
                    startDate: '2025-12-01',
                    weeks: [{
                        weekStart: '2025-12-01',
                        weekEnd: '2025-12-07',
                        weekNumber: 1,
                        weeksToGoal: 1,
                        workouts: [{ title: 'Run A', date: '2025-12-01', dayOfWeek: 1 }]
                    }],
                    fp: { planId: 'test', raceDateKey: '2026-01-01' }
                },
                workoutLogs: {}
            },
            version: 0
        }));

        await usePlanStore.persist.rehydrate();

        const revived = usePlanStore.getState().currentSchedule;
        expect(revived).not.toBeNull();
        expect(revived!.fp).toEqual({ planId: 'test', raceDateKey: '2026-01-01' });
    });

    it('drops a persisted schedule and clears logs when carrying no fingerprint (legacy)', async () => {
        usePlanStore.setState({ currentSchedule: structuredClone(mockPlan), workoutLogs: { 'legacy-w0-d0': 'completed' } });

        localStorage.setItem('plan-storage', JSON.stringify({
            state: {
                selectedPlanId: 'legacy',
                currentSchedule: {
                    raceDate: '2026-01-01',
                    startDate: '2025-12-01',
                    weeks: []
                },
                workoutLogs: { 'legacy-w0-d0': 'completed' }
            },
            version: 0
        }));

        await usePlanStore.persist.rehydrate();

        expect(usePlanStore.getState().currentSchedule).toBeNull();
        expect(usePlanStore.getState().workoutLogs).toEqual({});
    });

    it('slims persisted schedule by omitting redundant originalPlan and originalWeek', () => {
        usePlanStore.setState({
            selectedPlanId: 'test',
            currentSchedule: structuredClone(mockPlan)
        });

        const raw = JSON.parse(localStorage.getItem('plan-storage') || '{}');
        expect(raw.state.currentSchedule.originalPlan).toBeUndefined();
        expect(raw.state.currentSchedule.weeks[0].originalWeek).toBeUndefined();
    });

    it('preserves the exact chosen calendar date across persistence and rehydration', async () => {        // Choose a Sunday date in local time: e.g. 2026-10-18
        const chosenDate = new Date(2026, 9, 18); // Oct 18, 2026 (Sunday)
        usePlanStore.getState().setRaceDate(chosenDate);

        // Verify it was persisted to localStorage as calendar date YYYY-MM-DD
        const raw = JSON.parse(localStorage.getItem('plan-storage') || '{}');
        expect(raw.state.raceDate).toBe('2026-10-18');

        // Simulate fresh session load by clearing memory state and rehydrating from localStorage
        usePlanStore.setState({ raceDate: null });
        localStorage.setItem('plan-storage', JSON.stringify(raw));
        await usePlanStore.persist.rehydrate();

        const revivedRaceDate = usePlanStore.getState().raceDate;
        expect(revivedRaceDate).not.toBeNull();
        expect(revivedRaceDate!.getFullYear()).toBe(2026);
        expect(revivedRaceDate!.getMonth()).toBe(9);
        expect(revivedRaceDate!.getDate()).toBe(18);
        expect(revivedRaceDate!.getDay()).toBe(0); // Sunday, not Saturday (6)
    });

    it('migratePersistedState resets to defaults on garbage input instead of throwing', () => {
        const current = usePlanStore.getState();
        expect(() => migratePersistedState(null, current)).not.toThrow();
        expect(migratePersistedState(null, current)).toBe(current);
        expect(() => migratePersistedState({ raceDate: 42, currentSchedule: { weeks: null } }, current)).not.toThrow();
    });

    it('merge falls back to current state when persisted data is corrupt', async () => {
        // Start from empty in-memory state so a corrupt payload can't inject garbage
        usePlanStore.setState({ currentSchedule: null, workoutLogs: {} });
        localStorage.setItem('plan-storage', JSON.stringify({
            state: {
                selectedPlanId: 'test',
                raceDate: 'not-a-date',
                currentSchedule: {
                    raceDate: 'garbage',
                    startDate: 'garbage',
                    weeks: 'not-an-array',
                },
            },
            version: 0
        }));

        await expect(usePlanStore.persist.rehydrate()).resolves.not.toThrow();
        // Corrupt schedule is discarded; store stays usable
        expect(usePlanStore.getState().currentSchedule).toBeNull();
        expect(usePlanStore.getState().workoutLogs).toEqual({});
    });

    describe('schedule lifecycle, fingerprint guard & syncSchedule', () => {
        const canonicalPlan: Plan = {
            id: 'test_plan',
            name: 'Test Plan',
            type: 'Marathon',
            units: 'mi',
            schedule: [{
                workouts: [
                    { title: 'Run A', distance: [12, 14] },
                    { title: 'Run B', distance: 10 },
                    { title: 'Run C' },
                ]
            }]
        };

        const persistReorderedSchedule = (order: string[]) => {
            localStorage.setItem('plan-storage', JSON.stringify({
                state: {
                    selectedPlanId: 'test_plan',
                    raceDate: '2026-06-07',
                    units: 'mi',
                    raceInput: { distance: 'Marathon', time: '3:30:00' },
                    currentSchedule: {
                        raceDate: '2026-06-07',
                        startDate: '2026-06-01',
                        weeks: [{
                            weekStart: '2026-06-01',
                            weekEnd: '2026-06-07',
                            weekNumber: 1,
                            weeksToGoal: 1,
                            workouts: order.map((title, i) => ({
                                title,
                                date: `2026-06-0${i + 1}`,
                                dayOfWeek: i,
                            }))
                        }],
                        fp: { planId: 'test_plan', raceDateKey: '2026-06-07' }
                    },
                    workoutLogs: {}
                },
                version: 0
            }));
        };

        it('keeps a reordered schedule across rehydrate → syncSchedule with matching config', async () => {
            persistReorderedSchedule(['Run C', 'Run A', 'Run B']);
            await usePlanStore.persist.rehydrate();

            usePlanStore.getState().syncSchedule(canonicalPlan);

            const valid = selectValidSchedule(usePlanStore.getState());
            expect(valid).not.toBeNull();
            expect(valid!.weeks[0].workouts.map(w => w.title)).toEqual(['Run C', 'Run A', 'Run B']);
        });

        it('keeps a saved reorder when setPlanId/setRaceDate are called with the same values (URL init)', async () => {
            persistReorderedSchedule(['Run C', 'Run A', 'Run B']);
            await usePlanStore.persist.rehydrate();

            usePlanStore.getState().setPlanId('test_plan');
            usePlanStore.getState().setRaceDate(new Date(2026, 5, 7));
            usePlanStore.getState().syncSchedule(canonicalPlan);

            const valid = selectValidSchedule(usePlanStore.getState());
            expect(valid!.weeks[0].workouts.map(w => w.title)).toEqual(['Run C', 'Run A', 'Run B']);
        });

        it('regenerates canonical order and clears logs when race date changes', async () => {
            persistReorderedSchedule(['Run C', 'Run A', 'Run B']);
            await usePlanStore.persist.rehydrate();
            usePlanStore.getState().setWorkoutStatus(0, 0, 'completed');

            usePlanStore.getState().setRaceDate(new Date(2026, 7, 2));
            expect(selectValidSchedule(usePlanStore.getState())).toBeNull();
            expect(selectWorkoutStatus(0, 0)(usePlanStore.getState())).toBe('none');

            usePlanStore.getState().syncSchedule(canonicalPlan);
            const valid = selectValidSchedule(usePlanStore.getState());
            expect(valid!.weeks[0].workouts.map(w => w.title)).toEqual(['Run A', 'Run B', 'Run C']);
        });

        it('regenerates canonical order when plan changes', async () => {
            persistReorderedSchedule(['Run C', 'Run A', 'Run B']);
            await usePlanStore.persist.rehydrate();

            const plan2: Plan = { ...canonicalPlan, id: 'test_plan2' };
            usePlanStore.getState().setPlanId('test_plan2');
            expect(selectValidSchedule(usePlanStore.getState())).toBeNull();

            usePlanStore.getState().syncSchedule(plan2);
            const valid = selectValidSchedule(usePlanStore.getState());
            expect(valid!.weeks[0].workouts.map(w => w.title)).toEqual(['Run A', 'Run B', 'Run C']);
        });

        it('returns null from selectValidSchedule when fingerprint is missing or mismatched', () => {
            const legacy = structuredClone(mockPlan);
            delete (legacy as Partial<RenderedPlan>).fp;
            usePlanStore.setState({
                selectedPlanId: 'test',
                raceDate: new Date(2026, 0, 1),
                currentSchedule: legacy,
            });
            expect(selectValidSchedule(usePlanStore.getState())).toBeNull();

            usePlanStore.setState({
                selectedPlanId: 'other_plan',
                raceDate: new Date(2026, 0, 1),
                currentSchedule: structuredClone(mockPlan),
            });
            expect(selectValidSchedule(usePlanStore.getState())).toBeNull();

            usePlanStore.setState({
                selectedPlanId: 'test',
                raceDate: null,
                currentSchedule: structuredClone(mockPlan),
            });
            expect(selectValidSchedule(usePlanStore.getState())).toBeNull();
        });

        it('ignores syncSchedule when plan.id does not match selectedPlanId or raceDate is null', () => {
            usePlanStore.setState({
                selectedPlanId: 'other_plan',
                raceDate: new Date(2026, 5, 7),
                currentSchedule: null,
            });
            usePlanStore.getState().syncSchedule(canonicalPlan);
            expect(selectValidSchedule(usePlanStore.getState())).toBeNull();

            usePlanStore.setState({
                selectedPlanId: 'test_plan',
                raceDate: null,
                currentSchedule: null,
            });
            usePlanStore.getState().syncSchedule(canonicalPlan);
            expect(selectValidSchedule(usePlanStore.getState())).toBeNull();
        });
    });

    describe('selectWeeklyLoggedVolumes', () => {
        const twoWeekPlan: Plan = {
            id: 'vol_plan',
            name: 'Volume Plan',
            type: 'Marathon',
            units: 'mi',
            schedule: [
                {
                    workouts: [
                        { title: 'LT Run', distance: [12, 14] },
                        { title: 'Easy Run', distance: 10 },
                        { title: 'Rest' },
                    ]
                },
                {
                    workouts: [
                        { title: 'Long Run', distance: 16 },
                    ]
                }
            ]
        };

        beforeEach(() => {
            usePlanStore.setState({
                selectedPlanId: 'vol_plan',
                raceDate: new Date(2026, 5, 14), // week 0 starts 2026-06-01, week 1 starts 2026-06-08
                units: 'mi',
                currentSchedule: null,
                workoutLogs: {},
            });
            usePlanStore.getState().syncSchedule(twoWeekPlan);
        });

        it('sums completed and modified workouts, ignores skipped/untoggled, and returns null for future weeks', () => {
            const { setWorkoutStatus } = usePlanStore.getState();
            setWorkoutStatus(0, 0, 'completed'); // (12+14)/2 = 13 mi
            setWorkoutStatus(0, 1, 'modified');  // 10 mi
            setWorkoutStatus(0, 2, 'skipped');   // ignored

            // Today is mid-week 1 (2026-06-03): week 0 started, week 1 is in the future
            const volumes = selectWeeklyLoggedVolumes(usePlanStore.getState(), new Date(2026, 5, 3));
            expect(volumes).toEqual([23, null]);
        });

        it('converts logged volume to km and matches planned average when the full week is logged', () => {
            const { setWorkoutStatus, setUnits } = usePlanStore.getState();
            setWorkoutStatus(0, 1, 'completed'); // 10 mi -> 16.1 km
            setUnits('km');

            const afterEnd = new Date(2026, 5, 20);
            expect(selectWeeklyLoggedVolumes(usePlanStore.getState(), afterEnd)).toEqual([16.1, 0]);

            setUnits('mi');
            setWorkoutStatus(0, 0, 'completed');
            const schedule = selectValidSchedule(usePlanStore.getState())!;
            expect(selectWeeklyLoggedVolumes(usePlanStore.getState(), afterEnd)[0])
                .toBe(calculateWeeklyVolume(schedule.weeks[0], 'mi').average);
        });
    });
});
