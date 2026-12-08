import { useTheme, type ThemeMode } from '../hooks/useTheme';
import { twMerge } from 'tailwind-merge';
import clsx from 'clsx';

const MODES: Array<{ mode: ThemeMode; label: string }> = [
    { mode: 'light', label: 'Light' },
    { mode: 'system', label: 'System' },
    { mode: 'dark', label: 'Dark' },
];

const ICONS: Record<ThemeMode, React.ReactNode> = {
    light: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707m12.728 0l-.707.707M6.343 6.343l-.707.707m12.728 0l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
    ),
    system: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
    ),
    dark: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
    ),
};

/**
 * Theme picker as a segmented control (Light / System / Dark) with every mode
 * visible and directly selectable — replaces the old 3-state cycle button,
 * which hid the options and labelled itself with the current state instead
 * of the action. Labels collapse to icons on narrow surfaces (mobile sheet);
 * each segment keeps an accessible name and pressed state either way.
 */
export function ThemeToggle({ className = '' }: { className?: string }) {
    const { theme, setTheme } = useTheme();

    return (
        <div
            role="group"
            aria-label="Theme"
            className={twMerge('flex border border-rule bg-card p-0.5 rounded-none', className)}
        >
            {MODES.map(({ mode, label }) => {
                const active = theme === mode;
                return (
                    <button
                        key={mode}
                        type="button"
                        onClick={() => setTheme(mode)}
                        aria-pressed={active}
                        aria-label={`${label} theme`}
                        title={`${label} theme`}
                        className={clsx(
                            'flex items-center justify-center gap-1.5 px-2.5 py-1.5 min-h-[36px] text-xs font-semibold transition-colors',
                            active ? 'bg-ink text-paper font-bold' : 'text-pencil hover:text-ink',
                        )}
                    >
                        {ICONS[mode]}
                        <span className="hidden min-[480px]:inline">{label}</span>
                    </button>
                );
            })}
        </div>
    );
}
