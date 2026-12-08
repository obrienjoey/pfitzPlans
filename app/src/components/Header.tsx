import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { format, differenceInCalendarDays } from 'date-fns';
import { usePlanStore } from '../store/usePlanStore';
import { CalibrationForm } from './CalibrationForm';
import { ThemeToggle } from './ThemeToggle';

/**
 * Header — sticky bar with an interactive telemetry chip that opens the shared
 * calibration form (plan, recent result, race day, units) as a popover on
 * desktop and a bottom drawer on mobile.
 */

/** Compact runner shorthand so the chip never truncates mid-word.
 *  "Pfitzinger/Douglas: Up to 55 miles per week, 18-week schedule" → "Mar 18wk, ≤55 mi"
 *  "Faster Road Racing: 5K Schedule 1" → "5K S1" */
const shortPlanChip = (plan?: { name: string; type: string; weeks: number }): string => {
    if (!plan) return 'Select Plan';
    const sched = plan.name.match(/schedule\s*(\d+)/i)?.[1];
    if (/faster road racing/i.test(plan.name) && sched) {
        return `${plan.type} S${sched}`;
    }
    const upTo = plan.name.match(/up to\s*(\d+)\s*mi/i)?.[1];
    if (upTo) {
        const prefix = plan.type === 'Marathon' ? 'Mar' : plan.type === 'Half Marathon' ? 'HM' : plan.type;
        return `${prefix} ${plan.weeks}wk, ≤${upTo} mi`;
    }
    const range = plan.name.match(/(\d+)\s*[–-]\s*(\d+)\s*mi/i);
    if (range) {
        const prefix = plan.type === 'Marathon' ? 'Mar' : plan.type === 'Half Marathon' ? 'HM' : plan.type;
        return `${prefix} ${plan.weeks}wk, ${range[1]}–${range[2]} mi`;
    }
    return plan.weeks ? `${plan.type} ${plan.weeks}wk` : plan.name;
};

/** "0:45:00" → "45:00" so the chip reads like a result, not a timestamp. */
const shortTime = (t?: string): string => (t ?? '').replace(/^0:/, '');

export const Header = () => {
    const availablePlans = usePlanStore((s) => s.availablePlans);
    const selectedPlanId = usePlanStore((s) => s.selectedPlanId);
    const raceDate = usePlanStore((s) => s.raceDate);
    const units = usePlanStore((s) => s.units);
    const raceInput = usePlanStore((s) => s.raceInput);
    const [isOpen, setIsOpen] = useState(false);

    const popoverRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const mobileSheetRef = useRef<HTMLDivElement>(null);

    // Mobile drag-to-dismiss state
    const dragStartY = useRef<number | null>(null);
    const [dragOffset, setDragOffset] = useState(0);

    // Lock body scroll while open on mobile
    useEffect(() => {
        if (isOpen) {
            document.body.classList.add('drawer-open');
        } else {
            document.body.classList.remove('drawer-open');
        }
        return () => document.body.classList.remove('drawer-open');
    }, [isOpen]);

    // Close on outside click or escape key
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as Node;
            if (
                popoverRef.current?.contains(target) ||
                triggerRef.current?.contains(target) ||
                mobileSheetRef.current?.contains(target)
            ) {
                return;
            }
            // Ignore clicks inside portaled overlays (e.g. DatePicker popup)
            if ((target as HTMLElement).closest?.('[data-datepicker-popup]')) {
                return;
            }
            setIsOpen(false);
            setDragOffset(0);
        };
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsOpen(false);
                setDragOffset(0);
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('keydown', handleEsc);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEsc);
        };
    }, [isOpen]);

    const handleDragStart = (e: React.TouchEvent) => {
        dragStartY.current = e.touches[0].clientY;
    };

    const handleDragMove = (e: React.TouchEvent) => {
        if (dragStartY.current === null) return;
        const delta = e.touches[0].clientY - dragStartY.current;
        if (delta > 0) setDragOffset(delta);
    };

    const handleDragEnd = () => {
        if (dragOffset > 80) {
            setIsOpen(false);
            setDragOffset(0);
        } else {
            setDragOffset(0);
        }
        dragStartY.current = null;
    };

    const planInfo = availablePlans.find(p => p.id === selectedPlanId);
    const formattedRaceDate = raceDate ? format(new Date(raceDate), 'MMM d, yyyy') : 'Set race date';
    const daysToRace = raceDate ? differenceInCalendarDays(new Date(raceDate), new Date()) : null;
    const countdownLabel = daysToRace == null
        ? null
        : daysToRace > 0
            ? `${daysToRace} days to race`
            : daysToRace === 0
                ? 'Race day'
                : `${-daysToRace} days since race`;

    // Mobile Bottom Sheet Portal
    const mobileSheet = isOpen ? createPortal(
        <div className="fixed inset-0 z-[100] md:hidden" role="dialog" aria-modal="true" aria-label="My plan and paces settings">
            <div
                className="fixed inset-0 bg-ink/50 backdrop-blur-sm"
                onClick={() => { setIsOpen(false); setDragOffset(0); }}
            />
            <div
                ref={mobileSheetRef}
                className="fixed bottom-0 left-0 right-0 bg-card border-t border-rule shadow-2xl flex flex-col animate-sheet-slide-up"
                style={{
                    maxHeight: '85svh',
                    transform: dragOffset > 0 ? `translateY(${dragOffset}px)` : undefined,
                    transition: dragOffset > 0 ? 'none' : 'transform 0.3s cubic-bezier(0.32,0.72,0,1)',
                }}
            >
                {/* Drag Handle */}
                <div
                    className="flex-none pt-3 pb-2 flex flex-col items-center touch-none"
                    onTouchStart={handleDragStart}
                    onTouchMove={handleDragMove}
                    onTouchEnd={handleDragEnd}
                    aria-label="Drag to dismiss"
                >
                    <div className="w-10 h-1.5 bg-pencil/50" />
                </div>

                {/* Header */}
                <div className="flex-none flex items-center justify-between border-b border-rule px-4 pb-3">
                    <div>
                        <h2 className="font-display font-semibold text-xl text-ink leading-none">My plan &amp; paces</h2>
                        <p className="text-xs text-pencil mt-0.5">Plan, race day, and recent result</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <ThemeToggle />
                        <button
                            onClick={() => { setIsOpen(false); setDragOffset(0); }}
                            aria-label="Close settings"
                            className="p-1.5 bg-paper hover:bg-paper/70 text-pencil hover:text-ink border border-rule transition-colors min-w-[36px] min-h-[36px]"
                        >
                            ✕
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-4">
                    <CalibrationForm idPrefix="header-mobile" size="compact" datePlaceholder="Select Race Date" />
                </div>

                {/* Pinned Apply Button */}
                <div className="flex-none px-4 py-4 border-t border-rule bg-card">
                    <button
                        onClick={() => { setIsOpen(false); setDragOffset(0); }}
                        className="w-full py-3 bg-marker hover:bg-marker/90 active:bg-marker/80 text-paper font-bold text-sm transition-colors"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>,
        document.body
    ) : null;

    return (
        <>
            <header className="sticky top-0 z-50 backdrop-blur bg-paper/90 border-b border-rule transition-colors text-left print:hidden">
                <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-3 sm:gap-4 max-w-5xl min-w-0 w-full">
                    {/* Brand Logo & Title */}
                    <div className="flex items-center gap-2.5 shrink-0 min-w-0">
                        {/* Inline mark sized for 32px: the 512px PWA icon carries
                            padding that shrinks to an illegible squiggle up here.
                            A coach's red-pen ellipse around the initial reads at any size. */}
                        <svg viewBox="0 0 32 32" className="w-8 h-8 shrink-0" aria-hidden="true" focusable="false">
                            <rect x="1" y="1" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-rule" />
                            <ellipse cx="16" cy="16" rx="11.5" ry="9.5" fill="none" strokeWidth="2.4" transform="rotate(-8 16 16)" className="text-marker" stroke="currentColor" />
                            <text x="16" y="21.5" textAnchor="middle" fontSize="17" fontWeight="700" fontFamily="'Barlow Condensed', sans-serif" className="text-ink" fill="currentColor">R</text>
                        </svg>
                        <div>
                            <h1 className="font-display font-bold uppercase text-xl sm:text-2xl tracking-wide text-ink leading-none">
                                RacePlans
                            </h1>
                            <p className="text-xs text-pencil hidden sm:block">
                                Interactive training log
                            </p>
                        </div>
                    </div>

                    {/* Center / Right: Interactive Telemetry Chip */}
                    <div className="flex items-center gap-2 relative min-w-0 max-w-full">
                        <button
                            ref={triggerRef}
                            onClick={() => setIsOpen(!isOpen)}
                            aria-expanded={isOpen}
                            aria-label={`Open plan settings. Race: ${formattedRaceDate}${countdownLabel ? `, ${countdownLabel}` : ''}. Plan: ${planInfo ? planInfo.name : 'none selected'}. ${raceInput ? `Recent result ${raceInput.distance} ${raceInput.time}` : 'No recent result entered'}`}
                            title={planInfo ? planInfo.name : 'Select plan'}
                            className={`group relative flex items-center gap-2 sm:gap-3 px-3 py-2 sm:px-3.5 border transition-all duration-200 text-left bg-card min-w-0 max-w-[calc(100vw-8rem)] sm:max-w-full overflow-hidden ${
                                isOpen
                                    ? 'border-marker ring-2 ring-marker/30 shadow-md'
                                    : 'border-rule hover:border-pencil/80 hover:bg-ink/[0.02]'
                            }`}
                        >
                            <div className="w-2 h-2 rounded-full bg-marker shrink-0" aria-hidden="true" />
                            {/* Race date + countdown lead (the glanceable runner fact);
                                plan/result are secondary and yield on small screens. */}
                            <div className="flex flex-row items-center gap-2 min-w-0 overflow-hidden">
                                <span className={`font-data font-bold text-xs whitespace-nowrap ${raceDate ? 'text-marker' : 'text-ink'}`}>
                                    {formattedRaceDate}
                                </span>
                                {countdownLabel && (
                                    <span className="hidden min-[420px]:inline text-xs text-pencil whitespace-nowrap">
                                        {countdownLabel}
                                    </span>
                                )}
                                <span className="hidden md:inline-flex items-center gap-2 border-l border-rule pl-2.5 min-w-0">
                                    <span className="font-data text-xs text-pencil whitespace-nowrap truncate">
                                        {shortPlanChip(planInfo)}
                                    </span>
                                    {raceInput && (
                                        <span className="font-data text-xs text-pencil whitespace-nowrap">
                                            {raceInput.distance} {shortTime(raceInput.time)}
                                        </span>
                                    )}
                                </span>
                            </div>
                            <span className={`text-xs text-pencil transition-transform duration-200 ml-1 shrink-0 ${isOpen ? 'rotate-180 text-marker' : 'group-hover:text-ink'}`} aria-hidden="true">
                                ▾
                            </span>
                        </button>

                        {/* Desktop Global Controls */}
                        <div className="hidden sm:flex items-center gap-1.5 border-l border-rule pl-2">
                            <button
                                onClick={() => usePlanStore.getState().setUnits(units === 'mi' ? 'km' : 'mi')}
                                aria-label="Toggle units of measurement"
                                className="px-2.5 py-1.5 bg-card border border-rule hover:border-pencil/60 text-xs font-bold text-ink transition-colors"
                                title="Toggle Units"
                            >
                                {units}
                            </button>
                            <ThemeToggle />
                        </div>

                        {/* Desktop Dropdown Popover */}
                        {isOpen && (
                            <div
                                ref={popoverRef}
                                className="hidden md:block absolute right-0 top-full mt-2 w-[460px] bg-card border border-rule shadow-2xl p-5 z-50 animate-in text-left"
                            >
                                <div className="flex items-center justify-between border-b border-rule pb-3 mb-4">
                                    <div>
                                        <h3 className="font-display font-bold text-lg text-ink leading-none">My plan &amp; paces</h3>
                                        <p className="text-xs text-pencil mt-0.5">Plan, race day, and recent result</p>
                                    </div>
                                    <button
                                        onClick={() => setIsOpen(false)}
                                        className="text-pencil hover:text-ink p-1 text-xs"
                                        aria-label="Close popover"
                                    >
                                        ✕
                                    </button>
                                </div>

                                <CalibrationForm idPrefix="header-desktop" size="compact" datePlaceholder="Select Race Date" />

                                <div className="mt-5 pt-3 border-t border-rule flex justify-end">
                                    <button
                                        onClick={() => setIsOpen(false)}
                                        className="px-4 py-3 bg-marker hover:bg-marker/90 text-paper font-bold text-sm transition-colors min-h-[44px]"
                                    >
                                        Done
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </header>
            {mobileSheet}
        </>
    );
};
