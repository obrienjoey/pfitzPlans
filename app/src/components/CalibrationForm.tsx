import { usePlanStore } from '../store/usePlanStore';
import { VALID_RACE_DISTANCES } from '../lib/paceCalculator';
import { DatePicker } from './DatePicker';
import { TimeInput } from './TimeInput';
import clsx from 'clsx';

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
}

const TYPE_ORDER = ['5K', '10K', 'Half Marathon', 'Marathon'];

export const CalibrationForm = ({
    idPrefix,
    size = 'regular',
    showPlan = true,
    dateValue,
    onDateChange,
    datePlaceholder,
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
                            setRaceInput(raceInput ? { ...raceInput, distance: val } : { distance: val, time: '45:00' });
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
                    <TimeInput
                        id={`${idPrefix}-bench-time`}
                        value={raceInput?.time || ''}
                        onChange={(val) => {
                            setRaceInput(raceInput ? { ...raceInput, time: val } : { distance: '10K', time: val });
                        }}
                        raceDistance={raceInput?.distance}
                        size={pickerSize}
                        className="w-full"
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
