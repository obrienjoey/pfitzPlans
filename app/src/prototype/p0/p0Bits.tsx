/**
 * PROTOTYPE (throwaway) — presentational bits for the P0 redesign variants:
 * honest fields (direct-typing time, suggested-but-unset race day) and the
 * pace band that says "no result yet" instead of showing a preset as yours.
 * State/hook lives in p0Shared.ts.
 */
import { format } from 'date-fns';
import clsx from 'clsx';
import type { PlanInfo } from '../../config';
import { VALID_RACE_DISTANCES, formatTime, formatTimeHMS } from '../../lib/paceCalculator';
import { KM_PER_MILE } from '../../lib/constants';
import { DatePicker } from '../../components/DatePicker';
import {
    protoControlCls,
    protoLabelCls,
    type ProtoDistance,
    type ProtoPreview,
} from './p0Shared';

export function ProtoDistanceField({ id, value, onChange }: {
    id: string; value: ProtoDistance; onChange: (d: ProtoDistance) => void;
}) {
    return (
        <div className="min-w-0">
            <label htmlFor={id} className={protoLabelCls}>Recent result</label>
            <select
                id={id}
                className={protoControlCls}
                value={value}
                onChange={(e) => onChange(e.target.value as ProtoDistance)}
            >
                {VALID_RACE_DISTANCES.map((d) => (
                    <option key={d} value={d}>{d}</option>
                ))}
            </select>
        </div>
    );
}

/** Direct-typing time field (audit P2) with inline format guidance â€” no popup. */
export function ProtoTimeField({ id, value, onChange, invalid }: {
    id: string; value: string; onChange: (v: string) => void; invalid?: boolean;
}) {
    return (
        <div className="min-w-0">
            <label htmlFor={id} className={protoLabelCls}>Finish time</label>
            <input
                id={id}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="45:00"
                value={value}
                aria-invalid={invalid || undefined}
                onChange={(e) => onChange(e.target.value)}
                className={clsx(protoControlCls, 'tabular-nums', invalid && value && 'border-marker')}
            />
            <p className="text-[11px] text-pencil mt-1">Minutes:seconds, or hours:minutes:seconds â€” e.g. 1:42:30</p>
        </div>
    );
}

export function ProtoRaceDayField({ datePrefix, raceDate, onRaceDate, suggestedDate, weeks }: {
    datePrefix: string;
    raceDate: Date | null;
    onRaceDate: (d: Date) => void;
    suggestedDate: Date;
    weeks: number;
}) {
    return (
        <div className="min-w-0">
            <span id={`${datePrefix}-label`} className={protoLabelCls}>Race day</span>
            <DatePicker
                ariaLabel="Race day"
                value={raceDate}
                onChange={onRaceDate}
                size="sm"
                className="w-full"
                placeholder="Pick a date"
            />
            {!raceDate ? (
                <p className="text-[11px] text-pencil mt-1">
                    No date yet â€” Build uses{' '}
                    <button
                        type="button"
                        className="underline underline-offset-2 text-ink font-semibold"
                        onClick={() => onRaceDate(suggestedDate)}
                    >
                        {format(suggestedDate, 'EEE, MMM d')}
                    </button>{' '}
                    ({weeks} weeks out). Change it anytime.
                </p>
            ) : (
                <p className="text-[11px] text-pencil mt-1">{format(raceDate, 'EEEE, MMMM d, yyyy')}</p>
            )}
        </div>
    );
}

export function ProtoUnitsField({ labelId, units, onUnits }: {
    labelId: string; units: 'mi' | 'km'; onUnits: (u: 'mi' | 'km') => void;
}) {
    return (
        <div className="min-w-0">
            <span id={labelId} className={protoLabelCls}>Units</span>
            <div className="flex border border-rule bg-paper p-0.5" role="group" aria-labelledby={labelId}>
                {(['mi', 'km'] as const).map((u) => (
                    <button
                        key={u}
                        type="button"
                        aria-pressed={units === u}
                        onClick={() => onUnits(u)}
                        className={clsx(
                            'flex-1 py-1.5 font-data text-xs transition-colors min-h-[36px]',
                            units === u ? 'bg-ink text-paper font-bold' : 'text-pencil hover:text-ink',
                        )}
                    >
                        {u === 'mi' ? 'Miles' : 'Kilometres'}
                    </button>
                ))}
            </div>
        </div>
    );
}

/**
 * The pace band, honest edition: with no typed result it says so instead of
 * presenting the store's preset 10K/45:00 as the runner's own finish.
 */
export function ProtoPaceBand({ preview, planInfo, distance, timeText, units }: {
    preview: ProtoPreview | null;
    planInfo?: PlanInfo;
    distance: ProtoDistance;
    timeText: string;
    units: 'mi' | 'km';
}) {
    const splits = preview
        ? [
              { label: '5K', time: preview.equivalents['5K'], isBase: distance === '5K' },
              { label: '10K', time: preview.equivalents['10K'], isBase: distance === '10K' },
              { label: 'Half', time: preview.equivalents['Half Marathon'], isBase: distance === 'Half Marathon' },
              { label: 'Mar', time: preview.equivalents['Marathon'], isBase: distance === 'Marathon' },
          ]
        : [];
    const paceOf = (zone: 'Lactate Threshold' | 'VO2 Max') => {
        const r = preview?.paces[zone];
        if (!r) return 'â€”';
        const conv = units === 'km' ? r : { min: r.min * KM_PER_MILE, max: r.max * KM_PER_MILE };
        return `${formatTime(conv.min)}${conv.min !== conv.max ? ` â€“ ${formatTime(conv.max)}` : ''} /${units}`;
    };

    return (
        <figure aria-label="Pace band preview" className="min-w-0">
            <div className="bg-card border border-rule shadow-lg">
                <div className="h-1.5 bg-marker" aria-hidden="true" />
                <div className="px-4 sm:px-5 pt-3 pb-4">
                    <div className="flex items-baseline justify-between gap-3">
                        <figcaption className="font-data text-[11px] font-semibold text-pencil">Pace band</figcaption>
                        <span className="font-data text-[11px] text-marker font-bold whitespace-nowrap">
                            {planInfo ? `${planInfo.type} Â· ${planInfo.weeks} wk` : 'Select a plan'}
                        </span>
                    </div>
                    <div aria-live="polite" className="mt-3">
                        {preview ? (
                            <>
                                <p className="font-data text-xs text-pencil">
                                    Your <span className="text-ink font-bold">{timeText.trim()} {distance}</span> points to a{' '}
                                    <span className="text-ink font-bold">
                                        {formatTimeHMS(preview.equivalents[
                                            planInfo?.type === 'Half Marathon' ? 'Half Marathon'
                                            : planInfo?.type === '5K' ? '5K'
                                            : planInfo?.type === '10K' ? '10K'
                                            : 'Marathon'
                                        ])}
                                    </span>{' '}
                                    {planInfo?.type ?? 'Marathon'}.
                                </p>
                                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
                                    {splits.map((s) => (
                                        <div
                                            key={s.label}
                                            className={clsx(
                                                'px-2 py-2 border',
                                                s.isBase ? 'border-marker bg-marker/5' : 'border-rule bg-paper/60',
                                            )}
                                        >
                                            <dt className={clsx(
                                                'font-data text-[10px] font-bold',
                                                s.isBase ? 'text-marker' : 'text-pencil',
                                            )}>
                                                {s.label}{s.isBase ? ' â˜…' : ''}
                                            </dt>
                                            <dd className="font-data font-bold text-sm sm:text-base text-ink tabular-nums leading-tight">
                                                {formatTimeHMS(s.time)}
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                                <p className="font-data text-[11px] text-pencil mt-3 tabular-nums">
                                    LT <span className="text-ink font-bold">{paceOf('Lactate Threshold')}</span>
                                    {' Â· '}VOâ‚‚ <span className="text-ink font-bold">{paceOf('VO2 Max')}</span>
                                </p>
                            </>
                        ) : (
                            <div className="border border-dashed border-pencil/50 bg-paper/60 px-3 py-4 text-center">
                                <p className="font-data text-xs font-bold text-ink">No result entered yet</p>
                                <p className="text-xs text-pencil mt-1 leading-relaxed">
                                    Type a recent finish time and this band fills in with your
                                    goal time and training paces. Nothing here is guessed.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
                <div className="pace-perf h-3 border-t border-rule bg-paper" aria-hidden="true" />
            </div>
            <p className="font-data text-[11px] text-pencil mt-3">
                {preview
                    ? 'Tear this off for race day â€” every workout in your plan carries these paces.'
                    : 'Your tear-off race-day pace band will appear here.'}
            </p>
        </figure>
    );
}
