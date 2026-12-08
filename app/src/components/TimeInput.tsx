import { useState, useRef, useEffect, useId } from 'react';
import clsx from 'clsx';
import type { PickerSize } from './DatePicker';

interface TimeInputProps {
    /** Applied to the trigger input so a surrounding <label htmlFor> can name it. */
    id?: string;
    value: string;
    onChange: (value: string) => void;
    /** Layout classes only (width etc.) — font sizing is explicit via `size`. */
    className?: string;
    size?: PickerSize;
    raceDistance?: string;
}

const PRESETS_BY_DISTANCE: Record<string, Array<{ label: string, h: number, m: number, s: number }>> = {
    '5K': [{ label: '18:00', h: 0, m: 18, s: 0 }, { label: '20:00', h: 0, m: 20, s: 0 }, { label: '25:00', h: 0, m: 25, s: 0 }, { label: '30:00', h: 0, m: 30, s: 0 }],
    '10K': [{ label: '38:00', h: 0, m: 38, s: 0 }, { label: '45:00', h: 0, m: 45, s: 0 }, { label: '50:00', h: 0, m: 50, s: 0 }, { label: '1:00:00', h: 1, m: 0, s: 0 }],
    '15K': [{ label: '1:00:00', h: 1, m: 0, s: 0 }, { label: '1:15:00', h: 1, m: 15, s: 0 }, { label: '1:30:00', h: 1, m: 30, s: 0 }],
    'Half Marathon': [{ label: '1:30:00', h: 1, m: 30, s: 0 }, { label: '1:45:00', h: 1, m: 45, s: 0 }, { label: '2:00:00', h: 2, m: 0, s: 0 }],
    'Marathon': [{ label: 'Sub 3', h: 2, m: 59, s: 59 }, { label: '3:15:00', h: 3, m: 15, s: 0 }, { label: '3:30:00', h: 3, m: 30, s: 0 }, { label: '4:00:00', h: 4, m: 0, s: 0 }],
};

const parseValue = (val: string) => {
    if (!val) return { hours: 0, mins: 0, secs: 0 };
    const parts = val.split(':').map(p => parseInt(p, 10));
    let hours = 0, mins = 0, secs = 0;
    if (parts.length === 3) {
        [hours, mins, secs] = parts;
    } else if (parts.length === 2) {
        [mins, secs] = parts;
        hours = 0;
    } else if (parts.length === 1 && !isNaN(parts[0])) {
        hours = parts[0];
    }
    return {
        hours: isNaN(hours) ? 0 : hours,
        mins: isNaN(mins) ? 0 : mins,
        secs: isNaN(secs) ? 0 : secs,
    };
};

export const TimeInput = ({ id, value, onChange, className, size = 'sm', raceDistance }: TimeInputProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLInputElement>(null);
    const firstInputRef = useRef<HTMLInputElement>(null);

    const [prevValue, setPrevValue] = useState<string>(value);
    const initialParsed = parseValue(value);

    // Internal state for the individual fields
    const [h, setH] = useState(initialParsed.hours);
    const [m, setM] = useState(initialParsed.mins);
    const [s, setS] = useState(initialParsed.secs);

    if (value !== prevValue) {
        setPrevValue(value);
        const { hours, mins, secs } = parseValue(value);
        setH(hours);
        setM(mins);
        setS(secs);
    }

    const closePopup = () => {
        setIsOpen(false);
        triggerRef.current?.focus();
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Escape closes the popover and returns focus to the trigger field.
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                closePopup();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen]);

    const openPopup = () => {
        setIsOpen(!isOpen);
    };

    // Focus first input when opening
    useEffect(() => {
        if (isOpen && firstInputRef.current) {
            firstInputRef.current.select();
        }
    }, [isOpen]);

    const updateTime = (newH: number, newM: number, newS: number) => {
        setH(newH);
        setM(newM);
        setS(newS);

        // Format to H:MM:SS
        const formatted = `${newH}:${newM.toString().padStart(2, '0')}:${newS.toString().padStart(2, '0')}`;
        onChange(formatted);
    };

    const PRESETS = (raceDistance && PRESETS_BY_DISTANCE[raceDistance]) ? PRESETS_BY_DISTANCE[raceDistance] : PRESETS_BY_DISTANCE['Marathon'];

    const displayValue = `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;

    const sizeText = size === 'xs' ? 'text-xs' : size === 'md' ? 'text-base' : 'text-sm';

    return (
        <div className={clsx("relative min-w-0 max-w-full", className)} ref={containerRef}>
            <div className="relative group min-w-0 max-w-full">
                <input
                    id={id}
                    ref={triggerRef}
                    type="text"
                    readOnly
                    value={displayValue}
                    onClick={openPopup}
                    aria-label={id ? undefined : 'Race result time'}
                    aria-expanded={isOpen}
                    aria-haspopup="dialog"
                    className={clsx(
                        "w-full max-w-full bg-card border border-rule hover:border-pencil/60 rounded-none pl-9 pr-3 py-2 text-left text-ink font-data cursor-pointer focus:ring-2 focus:ring-marker/60 outline-none transition-colors",
                        sizeText,
                        isOpen && "ring-2 ring-marker/60 border-marker/60"
                    )}
                />
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-pencil pointer-events-none">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4" aria-hidden="true">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v5c0 .414.336.75.75h4a.75.75 0 000-1.5h-3.25V5z" clipRule="evenodd" />
                    </svg>
                </div>
            </div>

            {isOpen && (
                <div
                    role="dialog"
                    aria-label="Enter finish time"
                    className="animate-in p-4 bg-card border border-rule shadow-2xl z-[200] w-[240px] max-w-[calc(100vw-2rem)] absolute top-full right-0 left-auto mt-2"
                >
                    <div className="flex items-center justify-center gap-2 mb-4">
                        <div className="flex flex-col items-center">
                            <label htmlFor={`${uid}-h`} className="text-[11px] text-pencil font-semibold mb-1">Hours</label>
                            <input
                                id={`${uid}-h`}
                                ref={firstInputRef}
                                type="number"
                                min={0}
                                value={h}
                                aria-label="Hours"
                                onChange={(e) => updateTime(Math.max(0, parseInt(e.target.value) || 0), m, s)}
                                className="w-14 bg-paper border border-rule rounded-none py-2 text-center text-xl text-ink font-bold font-data focus:ring-2 focus:ring-marker outline-none"
                            />
                        </div>
                        <span className="text-xl text-pencil font-bold mt-4 font-data" aria-hidden="true">:</span>
                        <div className="flex flex-col items-center">
                            <label htmlFor={`${uid}-m`} className="text-[11px] text-pencil font-semibold mb-1">Minutes</label>
                            <input
                                id={`${uid}-m`}
                                type="number"
                                min={0}
                                max={59}
                                value={m}
                                aria-label="Minutes"
                                onChange={(e) => updateTime(h, Math.max(0, Math.min(59, parseInt(e.target.value) || 0)), s)}
                                className="w-14 bg-paper border border-rule rounded-none py-2 text-center text-xl text-ink font-bold font-data focus:ring-2 focus:ring-marker outline-none"
                            />
                        </div>
                        <span className="text-xl text-pencil font-bold mt-4 font-data" aria-hidden="true">:</span>
                        <div className="flex flex-col items-center">
                            <label htmlFor={`${uid}-s`} className="text-[11px] text-pencil font-semibold mb-1">Seconds</label>
                            <input
                                id={`${uid}-s`}
                                type="number"
                                min={0}
                                max={59}
                                value={s}
                                aria-label="Seconds"
                                onChange={(e) => updateTime(h, m, Math.max(0, Math.min(59, parseInt(e.target.value) || 0)))}
                                className="w-14 bg-paper border border-rule rounded-none py-2 text-center text-xl text-ink font-bold font-data focus:ring-2 focus:ring-marker outline-none"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="text-[11px] text-pencil font-semibold border-b border-rule pb-1 mb-2">
                            Quick select
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {PRESETS.map((p) => (
                                <button
                                    type="button"
                                    key={p.label}
                                    onClick={() => updateTime(p.h, p.m, p.s)}
                                    className="px-2 py-1.5 min-h-[36px] bg-paper hover:bg-paper/60 border border-rule hover:border-pencil/60 rounded-none text-xs font-medium text-ink hover:text-marker font-data transition-colors text-center"
                                >
                                    {p.label}
                                </button>
                            ))}
                        </div>
                        <button
                            type="button"
                            onClick={closePopup}
                            className="w-full mt-1 px-3 py-2 min-h-[40px] bg-ink text-paper font-data font-bold text-sm rounded-none transition-colors"
                        >
                            Done
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
