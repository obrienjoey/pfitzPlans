import { useState, useEffect } from 'react';
import type { RenderedWorkout, Distance } from '../types';
import clsx from 'clsx';
import { formatPlanLabel, cleanPlanTitle, formatPaceRange } from '../lib/formatters';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { getPaceZone, type TrainingPaces, type PaceZone } from '../lib/paceCalculator';
import { KM_PER_MILE } from '../lib/constants';
import { zoneColor } from '../lib/zoneColors';
import { usePlanStore, type WorkoutStatus } from '../store/usePlanStore';

const convert = (val: number, toMetric: boolean) => {
    if (toMetric) return Math.round(val * KM_PER_MILE * 10) / 10;
    return val;
};

const formatDistance = (dist?: Distance, units: 'mi' | 'km' = 'mi') => {
    if (dist === undefined) return null;
    const isMetric = units === 'km';
    if (typeof dist === 'number') {
        return `${convert(dist, isMetric)} ${units}`;
    }
    return `${convert(dist[0], isMetric)}–${convert(dist[1], isMetric)} ${units}`;
};

const GripIcon = () => (
    <svg viewBox="0 0 10 16" fill="currentColor" className="w-3 h-4" aria-hidden="true">
        <circle cx="2.5" cy="2.5" r="1.4" />
        <circle cx="7.5" cy="2.5" r="1.4" />
        <circle cx="2.5" cy="8" r="1.4" />
        <circle cx="7.5" cy="8" r="1.4" />
        <circle cx="2.5" cy="13.5" r="1.4" />
        <circle cx="7.5" cy="13.5" r="1.4" />
    </svg>
);

export interface DayCardProps {
    workout: RenderedWorkout;
    units: 'mi' | 'km';
    id?: string;
    paces?: TrainingPaces;
    date?: Date;
    isRaceDay?: boolean;
    isOver?: boolean;
    isActive?: boolean;
    weekIndex?: number;
    dayIndex?: number;
}

interface DayCardContentProps extends DayCardProps {
    setNodeRef?: (node: HTMLElement | null) => void;
    style?: React.CSSProperties;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    attributes?: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    listeners?: any;
}

const DayCardContent = ({
    workout,
    units,
    id,
    date,
    paces,
    isOver,
    isActive,
    isRaceDay,
    weekIndex,
    dayIndex,
    setNodeRef,
    style,
    attributes,
    listeners,
}: DayCardContentProps) => {
    const isRest = workout.tags?.includes('Rest') || workout.title.toLowerCase().includes('rest');
    const isRace = workout.tags?.includes('Race') || workout.title.toLowerCase().includes('goal race');
    const displayDate = date || workout.date;
    const today = new Date();
    const isToday = today.toDateString() === new Date(displayDate).toDateString();
    const isRaceDayCard = isRace || isRaceDay === true;
    const displayTitle = cleanPlanTitle(workout.title);

    const zone = getPaceZone(workout.title, workout.tags, workout.zone as PaceZone);
    const paceRange = (paces && zone) ? paces[zone] : null;
    const zc = zoneColor(zone);

    const paceString = (paceRange && zone === 'Recovery')
        ? `> ${formatPaceRange({ min: paceRange.min, max: paceRange.min }, units, false)}`
        : paceRange ? formatPaceRange(paceRange, units, false) : null;

    const status = usePlanStore(state => {
        if (weekIndex === undefined || dayIndex === undefined) return 'none';
        const key = `${state.selectedPlanId}-w${weekIndex}-d${dayIndex}`;
        return state.workoutLogs[key] || 'none';
    });
    const setWorkoutStatus = usePlanStore(state => state.setWorkoutStatus);

    const [menuOpen, setMenuOpen] = useState(false);
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        if (!menuOpen) return;
        const handleOutside = () => setMenuOpen(false);
        const handleEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
        document.addEventListener('click', handleOutside);
        document.addEventListener('keydown', handleEsc);
        return () => {
            document.removeEventListener('click', handleOutside);
            document.removeEventListener('keydown', handleEsc);
        };
    }, [menuOpen]);

    const toggleMenu = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        setMenuOpen(!menuOpen);
    };

    const selectStatus = (newStatus: WorkoutStatus, e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        if (weekIndex !== undefined && dayIndex !== undefined) {
            setWorkoutStatus(weekIndex, dayIndex, newStatus);
        }
        setMenuOpen(false);
    };

    const expandable = !isRest;
    const toggleExpand = () => {
        if (!expandable) return;
        setExpanded(v => !v);
    };

    // Drag lives on the grip handle only (attributes/listeners below), NOT on the
    // whole row: the row itself is a real expand <button> below, so keyboard users
    // activate it natively and pointer users never start a drag by clicking.
    // dnd-kit attributes carry role/tabIndex for the keyboard sensor — they belong
    // on the grip activator, not on a wrapper containing other buttons.
    const rowMain = (
        <>
            {/* Date with neat pen circle for today */}
            <span className="w-11 sm:w-14 flex-none flex items-center">
                <span className={clsx(
                    "font-data text-[11px] tracking-wide relative inline-block px-1 py-0.5",
                    isToday ? "text-marker font-bold" : "text-pencil"
                )}>
                    {isToday && (
                        <span aria-hidden="true" className="pen-circle pointer-events-none absolute inset-0 -m-0.5" />
                    )}
                    {new Date(displayDate).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })}
                </span>
            </span>

            {/* Title */}
            {/* Capped title column on desktop only: flex-1 pushed the pace/distance
                cluster to the far right edge of the 1024px sheet, leaving a
                whitespace chasm mid-row. On phones the title keeps flex-1 so
                description + pace under it have room to breathe. */}
            <span className="flex-1 min-w-0 lg:flex-none lg:w-[400px] flex flex-col justify-center gap-0.5 text-left">
                <span className="flex items-baseline gap-2 min-w-0">
                    <span
                        className={clsx(
                            "text-sm truncate block",
                            status === 'skipped' && "line-through opacity-60"
                        )}
                        style={{
                            color: isRest ? 'var(--pencil)' : 'var(--ink)',
                            fontStyle: isRest ? 'italic' : undefined,
                            borderLeft: !isRest ? `2px solid var(--ink)` : undefined,
                            paddingLeft: !isRest ? 6 : 0,
                            fontWeight: isRaceDayCard ? 700 : undefined,
                        }}
                    >
                        {displayTitle}
                    </span>
                    {isRaceDayCard && (
                        <span className="text-marker font-data text-[10px] font-bold flex-none">Race</span>
                    )}
                </span>
                {workout.description && (
                    <span
                        className={clsx(
                            "text-xs text-pencil truncate block",
                            status === 'skipped' && "line-through opacity-60"
                        )}
                    >
                        {formatPlanLabel(workout.description, units)}
                    </span>
                )}
                {paceString && !isRest && zone && (
                    <span className="lg:hidden font-data text-[11px] text-ink truncate block">
                        {paceString} <span className="text-pencil">/{units}</span>
                    </span>
                )}
            </span>
        </>
    );

    return (
        <div
            id={id}
            ref={setNodeRef}
            style={style}
            className={clsx(
                "group border-b border-rule last:border-b-0 select-none transition-all duration-150 relative",
                isRest && "text-pencil",
                isRaceDayCard && "bg-marker/5",
                status === 'skipped' && "opacity-45 hover:opacity-60",
                isActive && "opacity-25 bg-[repeating-linear-gradient(45deg,transparent,transparent_8px,rgba(0,0,0,0.06)_8px,rgba(0,0,0,0.06)_16px)] border border-rule",
                isOver && !isActive && "bg-ink/5 border-l-4 border-l-marker shadow-inner"
            )}
        >
            {/* Magnetic top beam indicator on drop target */}
            {isOver && !isActive && (
                <div className="absolute top-0 inset-x-0 h-1 bg-marker animate-pulse z-10" />
            )}

            {/* Floating swap target badge */}
            {isOver && !isActive && (
                <div className="absolute right-3 top-2 bg-ink text-paper font-data text-[10px] font-bold px-2 py-0.5 shadow z-10" aria-hidden="true">
                    Drop to swap workout here
                </div>
            )}

            {/* Header row — expand is a real button (keyboard + screen-reader native);
                rest rows are inert text. The sortable wrapper above is only the
                drag transform target; the grip button below is the activator. */}
            <div className="relative flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 min-h-[44px]">
                {expandable ? (
                    <button
                        type="button"
                        onClick={toggleExpand}
                        aria-expanded={expanded}
                        aria-label={`${expanded ? 'Hide' : 'Show'} details for ${displayTitle} on ${new Date(displayDate).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}`}
                        className="flex-1 lg:flex-none min-w-0 max-w-full flex items-center gap-2 sm:gap-3 text-left self-stretch -my-2 py-2 rounded-none cursor-pointer hover:bg-ink/[0.02] transition-colors"
                    >
                        {rowMain}
                        <span aria-hidden="true" className={clsx("flex-none text-pencil text-[10px] transition-transform duration-200", expanded && "rotate-90")}>
                            ▸
                        </span>
                    </button>
                ) : (
                    <div className="flex-1 lg:flex-none min-w-0 max-w-full flex items-center gap-2 sm:gap-3 self-stretch -my-2 py-2">
                        {rowMain}
                    </div>
                )}

                {/* Distance & Action triggers */}
                <div className="flex-none flex items-center gap-2 sm:gap-3">
                    {paceString && !isRest && zone && (
                        <span className="hidden lg:inline font-data text-xs whitespace-nowrap text-ink">
                            {paceString}
                        </span>
                    )}
                    <span className={clsx(
                        "font-data text-sm font-bold whitespace-nowrap w-auto sm:w-[76px] text-right",
                        isRest ? "text-pencil font-normal" : "text-ink",
                        isRaceDayCard && "text-marker"
                    )}>
                        {workout.distance ? formatDistance(workout.distance, units) : '—'}
                    </span>
                    {weekIndex !== undefined && dayIndex !== undefined && !isRest && (
                        <div className="relative shrink-0">
                            <button
                                type="button"
                                onClick={toggleMenu}
                                onMouseDown={(e) => e.stopPropagation()}
                                className="w-11 h-11 -m-3 flex items-center justify-center rounded-full group/status"
                                title="Mark workout status"
                                aria-label="Mark workout status"
                                aria-haspopup="menu"
                                aria-expanded={menuOpen}
                            >
                                <span
                                    className={clsx(
                                        "w-5 h-5 rounded-full flex items-center justify-center transition-all duration-200",
                                        status === 'completed' && "bg-ink text-paper font-extrabold",
                                        status === 'skipped' && "border border-pencil/60 text-pencil font-extrabold",
                                        status === 'modified' && "bg-marker text-paper font-extrabold",
                                        status === 'none' && "border border-rule group-hover/status:border-pencil/60"
                                    )}
                                >
                                    {status === 'completed' && <span className="text-[10px] font-bold">✓</span>}
                                    {status === 'skipped' && <span className="text-[10px] font-bold">✗</span>}
                                    {status === 'modified' && <span className="text-[10px] font-bold">✎</span>}
                                    {status === 'none' && <span className="text-[10px] text-pencil">✓</span>}
                                </span>
                            </button>
                            {menuOpen && (
                                <div
                                    role="menu"
                                    aria-label="Mark workout status"
                                    onMouseDown={(e) => e.stopPropagation()}
                                    className="absolute right-0 top-8 z-30 w-32 bg-card border border-rule shadow-2xl p-1 flex flex-col gap-0.5 animate-in"
                                >
                                    <button type="button" role="menuitem" onClick={(e) => selectStatus('completed', e)} className="px-2.5 py-2 min-h-[44px] text-[11px] font-bold text-ink hover:bg-ink/5 font-data text-left">✓ Completed</button>
                                    <button type="button" role="menuitem" onClick={(e) => selectStatus('modified', e)} className="px-2.5 py-2 min-h-[44px] text-[11px] font-bold text-marker hover:bg-marker/10 font-data text-left">✎ Modified</button>
                                    <button type="button" role="menuitem" onClick={(e) => selectStatus('skipped', e)} className="px-2.5 py-2 min-h-[44px] text-[11px] font-bold text-pencil hover:bg-ink/5 font-data text-left">✗ Skipped</button>
                                    {status !== 'none' && (
                                        <button type="button" role="menuitem" onClick={(e) => selectStatus('none', e)} className="px-2.5 py-2 min-h-[44px] text-[11px] font-bold text-marker border-t border-rule mt-0.5 font-data text-left">↺ Clear</button>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                    {/* The one true drag activator: mouse/touch drag and dnd-kit
                        keyboard pickup (focus grip, Space to lift, arrows to move)
                        both start here — and nowhere else on the row. */}
                    <button
                        type="button"
                        {...attributes}
                        {...listeners}
                        className="flex-none w-9 h-9 -my-1 rounded flex items-center justify-center text-pencil cursor-grab active:cursor-grabbing hover:text-ink active:scale-125 active:bg-marker/10 active:text-marker transition-all touch-none"
                        title="Drag to reschedule"
                        aria-label={`Drag to reschedule ${displayTitle}. Press Space to pick up, arrow keys to move, Space to drop.`}
                    >
                        <GripIcon />
                    </button>
                </div>
            </div>

            {/* Session Docket (Variant B) */}
            {expanded && expandable && (
                <div className="mx-3 sm:mx-4 mb-3 p-3 bg-paper border border-rule shadow-sm animate-in">
                    <div className="flex items-center justify-between gap-2 border-b border-rule pb-2 mb-2.5">
                        <div className="flex items-center gap-2">
                            <span
                                className="w-2.5 h-2.5 rounded-full flex-none"
                                style={{ backgroundColor: zc ?? 'var(--pencil)' }}
                            />
                            <span className="font-data text-xs font-bold text-ink">
                                {zone || 'Workout target'}
                            </span>
                            {paceString && (
                                <span className="font-data text-xs font-bold px-2 py-0.5 bg-card border border-rule text-ink">
                                    {paceString} <span className="text-pencil font-normal text-[10px]">/{units}</span>
                                </span>
                            )}
                        </div>
                        {workout.distance && (
                            <span className="font-data text-xs text-pencil">
                                Target: <strong className="text-ink">{formatDistance(workout.distance, units)}</strong>
                            </span>
                        )}
                    </div>

                    {workout.description ? (
                        <p className="text-xs text-ink leading-relaxed">
                            {formatPlanLabel(workout.description, units)}
                        </p>
                    ) : (
                        <p className="text-xs text-pencil italic">Follow target pace zone guidance.</p>
                    )}

                    {/* Fast logging controls inside the docket */}
                    {weekIndex !== undefined && dayIndex !== undefined && (
                        <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-rule/60">
                            <span className="text-[11px] font-semibold text-pencil mr-1">Log:</span>
                            <button type="button"
                                onClick={() => setWorkoutStatus(weekIndex, dayIndex, 'completed')}
                                className={clsx(
                                    "px-2 py-1 text-[11px] font-data font-bold border transition-colors",
                                    status === 'completed'
                                        ? "bg-ink text-paper border-ink"
                                        : "bg-card border-rule text-ink hover:border-pencil"
                                )}
                            >
                                ✓ Completed
                            </button>
                            <button type="button"
                                onClick={() => setWorkoutStatus(weekIndex, dayIndex, 'modified')}
                                className={clsx(
                                    "px-2 py-1 text-[11px] font-data font-bold border transition-colors",
                                    status === 'modified'
                                        ? "bg-marker text-paper border-marker"
                                        : "bg-card border-rule text-marker hover:border-marker/50"
                                )}
                            >
                                ✎ Modified
                            </button>
                            <button type="button"
                                onClick={() => setWorkoutStatus(weekIndex, dayIndex, 'skipped')}
                                className={clsx(
                                    "px-2 py-1 text-[11px] font-data font-bold border transition-colors",
                                    status === 'skipped'
                                        ? "bg-pencil text-paper border-pencil"
                                        : "bg-card border-rule text-pencil hover:border-pencil"
                                )}
                            >
                                ✗ Skipped
                            </button>
                            {status !== 'none' && (
                                <button type="button"
                                    onClick={() => setWorkoutStatus(weekIndex, dayIndex, 'none')}
                                    className="ml-auto text-[10px] font-data text-pencil hover:text-marker"
                                >
                                    Reset
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

const DraggableDayCard = (props: DayCardProps & { id: string }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id: props.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.3 : 1,
        zIndex: isDragging ? 10 : undefined,
        touchAction: isDragging ? 'none' : 'auto',
    };

    return (
        <DayCardContent
            {...props}
            setNodeRef={setNodeRef}
            style={style}
            attributes={attributes}
            listeners={listeners}
        />
    );
};

export const DayCard = (props: DayCardProps) => {
    if (props.id) {
        return <DraggableDayCard {...props} id={props.id} />;
    }
    return <DayCardContent {...props} />;
};
