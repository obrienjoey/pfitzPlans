import { format, addDays } from 'date-fns';
import type { RenderedPlan } from '../types';
import { formatPlanLabel, formatPaceRange } from './formatters';
import { getPaceZone, type TrainingPaces } from './paceCalculator';

const isRestWorkout = (title: string, tags?: string[]): boolean =>
    tags?.includes('Rest') === true || title.toLowerCase().includes('rest');

/** RFC 5545 text escaping for SUMMARY/DESCRIPTION values. */
const escapeText = (value: string): string =>
    value
        .replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/\r\n|\n|\r/g, '\\n');

/** Fold long content lines at 75 octets per RFC 5545 §3.1 (continuation lines start with a space). */
const foldLine = (line: string): string => {
    if (line.length <= 75) return line;
    const parts: string[] = [];
    let rest = line;
    parts.push(rest.slice(0, 75));
    rest = rest.slice(75);
    while (rest.length > 0) {
        parts.push(` ${rest.slice(0, 74)}`);
        rest = rest.slice(74);
    }
    return parts.join('\r\n');
};

const slugify = (value: string): string =>
    value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan';

/**
 * Build an iCalendar (.ics) file for a rendered schedule. Workouts carry no
 * time-of-day in the plan data, so events are all-day (VALUE=DATE) — importing
 * them blocks out the training day without inventing a start time. Rest days
 * are excluded: they are the absence of a workout, not calendar entries.
 */
export const buildCalendarFile = (
    schedule: RenderedPlan,
    options: { planName: string; units: 'mi' | 'km'; paces?: TrainingPaces },
): string => {
    const { planName, units, paces } = options;
    const stamp = format(new Date(), "yyyyMMdd'T'HHmmss'Z'");
    const calName = escapeText(planName);
    const lines: string[] = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//RacePlans//Training Plan//EN',
        `X-WR-CALNAME:${calName}`,
    ];

    schedule.weeks.forEach((week, weekIndex) => {
        week.workouts.forEach((workout, dayIndex) => {
            if (isRestWorkout(workout.title, workout.tags)) return;
            const start = format(workout.date, 'yyyyMMdd');
            const end = format(addDays(workout.date, 1), 'yyyyMMdd');
            const summary = escapeText(workout.title);
            const zone = getPaceZone(workout.title, workout.tags, workout.zone);
            const paceRange = paces && zone ? paces[zone] : null;
            const paceText = paceRange
                ? zone === 'Recovery'
                    ? `Pace: slower than ${formatPaceRange({ min: paceRange.min, max: paceRange.min }, units, false)} /${units}`
                    : `Pace: ${formatPaceRange(paceRange, units, false)} /${units}`
                : null;
            const descriptionParts = [
                workout.description ? formatPlanLabel(workout.description, units) : null,
                paceText,
                `Week ${week.weekNumber} of ${schedule.weeks.length} — ${planName}`,
            ].filter(Boolean);
            const uid = `${slugify(planName)}-${start}-w${weekIndex}-d${dayIndex}@raceplans`;

            lines.push(
                'BEGIN:VEVENT',
                `UID:${uid}`,
                `DTSTAMP:${stamp}`,
                `DTSTART;VALUE=DATE:${start}`,
                `DTEND;VALUE=DATE:${end}`,
                `SUMMARY:${summary}`,
                `DESCRIPTION:${escapeText(descriptionParts.join('\n'))}`,
                'END:VEVENT',
            );
        });
    });

    lines.push('END:VCALENDAR');
    return lines.map(foldLine).join('\r\n') + '\r\n';
};

/** Trigger a browser download of the plan as an .ics file. */
export const downloadCalendar = (
    schedule: RenderedPlan,
    options: { planName: string; units: 'mi' | 'km'; paces?: TrainingPaces },
): void => {
    const content = buildCalendarFile(schedule, options);
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slugify(options.planName)}-training-plan.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
};
