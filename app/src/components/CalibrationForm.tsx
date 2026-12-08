import { useState } from 'react';
import { format } from 'date-fns';
import { usePlanStore } from '../store/usePlanStore';
import { VALID_RACE_DISTANCES, parseTimeString } from '../lib/paceCalculator';
import { DatePicker } from './DatePicker';
import clsx from 'clsx';

/**
 * Finish-time entry by direct typing ("45:00", "1:42:30") — runners know their
 * result as a string, so the field accepts exactly that (P0 fold-in; replaces
 * the old segmented popup TimeInput). Text is committed to the store only
 * when it parses (or is cleared), so pace previews never consume garbage;
 * invalid intermediates stay visible locally with guidance.
 */
const RaceTimeInput = ({ id, value, onChange, compact }: {
    id: string;
    value: string;
    onChange: (time: string) => void;
    compact?: boolean;
}) => {
    const [text, setText] = useState(value);
    const [prevValue, setPrevValue] = useState(value);
    if (value !== prevValue) {
        setPrevValue(value);
        setText(value);
    }
    const invalid = text.trim() !== '' && parseTimeString(text) == null;
    const hintId = `${id}-hint`;
    return (
        <div className="min-w-0">
            <input
                id={id}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="45:00"
                value={text}
                aria-invalid={invalid || undefined}
                aria-describedby={hintId}
                onChange={(e) => {
                    const raw = e.target.value;
                    setText(raw);
                    if (raw.trim() === '' || parseTimeString(raw) != null) onChange(raw.trim());
                }}
                className={clsx(
                    'w-full bg-paper border border-rule hover:border-pencil/60 rounded-none px-3 py-2 font-data text-ink outline-none transition-colors tabular-nums',
                    compact ? 'text-xs' : 'text-sm',
                    invalid && 'border-marker',
                )}
            />
            <p id={hintId} className={clsx('text-[11px] mt-1', invalid ? 'text-marker font-semibold' : 'text-pencil')}>
                {invalid
                    ? 'Use minutes:seconds (45:00) or hours:minutes:seconds (1:42:30)'
                    : 'Minutes:seconds, or hours:minutes:seconds'}
            </p>
        </div>
    );
};

/**
 * The one calibration form (plan, recent result, race day, units), shared by
 * the landing hero and the header settings popover/drawer so the two surfaces
 * can never drift apart again. Reachable from both, sized explicitly via
 * `size` ('compact' in the header, 'regular' on the landing page).
 */
interface CalibrationFormProps {
    /** Unique prefix for htmlFor/id pairs — the form may be mounted twice (drawer + popover). */
    idPrefix: string;
    size?: 'compact' | 'regular';
    showPlan?: boolean;
    /** Override the displayed race date (landing shows the proposed default before building). */
    dateValue?: Date | null;
    onDateChange?: (date: Date) => void;
    datePlaceholder?: string;
    /** Landing only: offer a computed race day explicitly when none is set yet,
     *  instead of silently presenting the computed date as if chosen. */
    dateSuggestion?: { date: Date; weeks: number };
}

const TYPE_ORDER = ['5K', '10K', 'Half Marathon', 'Marathon'];

export const CalibrationForm = ({
    idPrefix,
    size = 'regular',
    showPlan = true,
    dateValue,
    onDateChange,
    datePlaceholder,
    dateSuggestion,
}: CalibrationFormProps) => {
    const selectedPlanId = usePlanStore((s) => s.selectedPlanId);
    const setPlanId = usePlanStore((s) => s.setPlanId);
    const raceDate = usePlanStore((s) => s.raceDate);
    const setRaceDate = usePlanStore((s) => s.setRaceDate);
    const units = usePlanStore((s) => s.units);
    const setUnits = usePlanStore((s) => s.setUnits);
    const raceInput = usePlanStore((s) => s.raceInput);
    const setRaceInput = usePlanStore((s) => s.setRaceInput);
    const availablePlans = usePlanStore((s) => s.availablePlans);

    const compact = size === 'compact';
    const pickerSize = compact ? 'xs' : 'sm';
    const fieldText = compact ? 'text-xs' : 'text-sm';
    const labelCls = 'block text-xs font-semibold text-ink mb-1.5';
    const controlCls = clsx(
        'w-full bg-paper border border-rule hover:border-pencil/60 rounded-none px-3 py-2 font-data text-ink focus:ring-1 focus:ring-marker outline-none transition-colors',
        fieldText,
    );

    const groupedPlans = TYPE_ORDER
        .map((type) => ({ type, plans: availablePlans.filter((p) => p.type === type) }))
        .filter((group) => group.plans.length > 0);
    // Any future plan types not in the known order still appear, after the known ones.
    const knownTypes = new Set(TYPE_ORDER);
    const extraPlans = availablePlans.filter((p) => !knownTypes.has(p.type));
    if (extraPlans.length > 0) {
        groupedPlans.push({ type: 'Other', plans: extraPlans });
    }

    const handleDateChange = onDateChange ?? ((d: Date) => setRaceDate(d));

    return (
        <div className="space-y-4 text-left">
            {showPlan && (
                <div>
                    <label htmlFor={`${idPrefix}-plan`} className={labelCls}>
                        Plan
                    </label>
                    <select
                        id={`${idPrefix}-plan`}
                        value={selectedPlanId}
                        onChange={(e) => setPlanId(e.target.value)}
                        className={controlCls}
                    >
                        {groupedPlans.map(({ type, plans }) => (
                            <optgroup key={type} label={type}>
                                {plans.map((plan) => (
                                    <option key={plan.id} value={plan.id}>
                                        {plan.name}
                                    </option>
                                ))}
                            </optgroup>
                        ))}
                    </select>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                    <label htmlFor={`${idPrefix}-bench-dist`} className={labelCls}>
                        Recent result
                    </label>
                    <select
                        id={`${idPrefix}-bench-dist`}
                        className={controlCls}
                        value={raceInput?.distance || '10K'}
                        onChange={(e) => {
                            const val = e.target.value as (typeof VALID_RACE_DISTANCES)[number];
                            setRaceInput(raceInput ? { ...raceInput, distance: val } : { distance: val, time: '' });
                        }}
                    >
                        {VALID_RACE_DISTANCES.map((dist) => (
                            <option key={dist} value={dist}>
                                {dist}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="min-w-0">
                    <label htmlFor={`${idPrefix}-bench-time`} className={labelCls}>
                        Finish time
                    </label>
                    <RaceTimeInput
                        id={`${idPrefix}-bench-time`}
                        value={raceInput?.time || ''}
                        compact={compact}
                        onChange={(val) => {
                            setRaceInput(raceInput ? { ...raceInput, time: val } : { distance: '10K', time: val });
                        }}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                    <span id={`${idPrefix}-race-day-label`} className={labelCls}>
                        Race day
                    </span>
                    <DatePicker
                        ariaLabel="Race day"
                        value={dateValue !== undefined ? dateValue : raceDate}
                        onChange={handleDateChange}
                        size={pickerSize}
                        className="w-full"
                        placeholder={datePlaceholder ?? 'Select race date'}
                    />
                    {dateSuggestion && !(dateValue !== undefined ? dateValue : raceDate) && (
                        <p className="text-[11px] text-pencil mt-1">
                            No date yet — Build uses{' '}
                            <button
                                type="button"
                                className="underline underline-offset-2 text-ink font-semibold"
                                onClick={() => handleDateChange(dateSuggestion.date)}
                            >
                                {format(dateSuggestion.date, 'EEE, MMM d')}
                            </button>{' '}
                            ({dateSuggestion.weeks} weeks out). Change it anytime.
                        </p>
                    )}
                </div>
                <div className="min-w-0">
                    <span id={`${idPrefix}-units-label`} className={labelCls}>
                        Units
                    </span>
                    <div className="flex border border-rule bg-paper p-0.5" role="group" aria-labelledby={`${idPrefix}-units-label`}>
                        <button
                            type="button"
                            aria-pressed={units === 'mi'}
                            aria-label="Show distances in miles"
                            onClick={() => setUnits('mi')}
                            className={clsx(
                                'flex-1 py-1.5 font-data text-xs transition-colors min-h-[36px]',
                                units === 'mi' ? 'bg-ink text-paper font-bold' : 'text-pencil hover:text-ink',
                            )}
                        >
                            Miles
                        </button>
                        <button
                            type="button"
                            aria-pressed={units === 'km'}
                            aria-label="Show distances in kilometres"
                            onClick={() => setUnits('km')}
                            className={clsx(
                                'flex-1 py-1.5 font-data text-xs transition-colors min-h-[36px]',
                                units === 'km' ? 'bg-ink text-paper font-bold' : 'text-pencil hover:text-ink',
                            )}
                        >
                            Kilometres
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
