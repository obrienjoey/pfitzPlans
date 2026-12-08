import type { PaceZone } from './lib/paceCalculator';

export type Distance = number | [number, number];

export interface Workout {
    title: string;
    description?: string;
    distance?: Distance;
    tags?: string[];
    /** Explicit training zone — preferred over title-string inference (see getPaceZone). */
    zone?: PaceZone;
}

export interface WeeklyVolume {
    min: number;
    max: number;
    average: number;
    formatted: string;
}

export interface Week {
    description?: string;
    distance?: number;
    workouts: Workout[];
}

export type PlanType =
    | "Base"
    | "Multiple Distances"
    | "Marathon"
    | "Half Marathon"
    | "5K"
    | "10K"
    | "15k/10m"
    | "50K"
    | "100K"
    | "100M";

export interface Plan {
    id: string;
    name: string;
    description?: string;
    type: PlanType;
    /** Section-relative display label (e.g. "Schedule 1", "18 weeks · up to 55 mi"). */
    shortName?: string;
    /** First-week mileage in the plan's source units (mi). */
    startingMi?: number;
    /** Peak-week mileage in the plan's source units (mi). */
    peakMi?: number;
    units: "mi" | "km";
    source?: string;
    schedule: Week[];
}

/** Catalog entry shown in pickers — generated from plan YAML by scripts/generate-manifest.js. */
export interface PlanInfo {
    id: string;
    name: string;
    description: string;
    type: 'Marathon' | 'Half Marathon' | '5K' | '10K';
    weeks: number;
    path: string;
    shortName?: string;
    startingMi?: number;
    peakMi?: number;
}

export interface RenderedWorkout extends Workout {
    date: Date;
    dayOfWeek: number; // 0-6
}

export interface RenderedWeek {
    weekStart: Date;
    weekEnd: Date;
    weeksToGoal: number;
    weekNumber: number;
    originalWeek?: Week;
    workouts: RenderedWorkout[];
}

export interface ScheduleFingerprint {
    /** The plan this schedule was generated for. */
    planId: string;
    /** The normalised (yyyy-MM-dd) race date this schedule was generated for. */
    raceDateKey: string;
}

export interface RenderedPlan {
    originalPlan?: Plan;
    raceDate: Date;
    startDate: Date;
    weeks: RenderedWeek[];
    /** Configuration this schedule was generated for — used to guard durable reuse. */
    fp: ScheduleFingerprint;
}
