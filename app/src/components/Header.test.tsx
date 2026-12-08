import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { Header } from './Header';
import { CalibrationForm } from './CalibrationForm';
import { usePlanStore } from '../store/usePlanStore';

describe('Header finish-time entry', () => {
    beforeEach(() => {
        Object.defineProperty(window, 'matchMedia', {
            writable: true,
            value: (query: string) => ({
                matches: false,
                media: query,
                onchange: null,
                addListener: () => {},
                removeListener: () => {},
                addEventListener: () => {},
                removeEventListener: () => {},
                dispatchEvent: () => false,
            }),
        });
    });

    it('finish time is a direct-typed field, empty until entered', () => {
        usePlanStore.getState().setRaceInput(null);
        render(<CalibrationForm idPrefix="test" />);
        const input = screen.getByRole('textbox', { name: /finish time/i });
        expect(input.className).not.toContain('font-mono');
        expect(input).toHaveValue('');
        expect(input).toHaveAttribute('placeholder', '45:00');
    });

    it('allows changing race date and race time from the mobile bottom drawer', () => {
        usePlanStore.getState().setRaceDate(new Date('2026-10-01'));
        usePlanStore.getState().setRaceInput({ distance: '10K', time: '0:45:00' });
        render(<Header />);
        
        // Open drawer
        const trigger = screen.getByRole('button', { name: /open plan settings/i });
        fireEvent.click(trigger);

        // Mobile drawer dialog should be open
        const drawer = screen.getByRole('dialog', { name: /my plan and paces settings/i });
        expect(drawer).toBeInTheDocument();

        // Find DatePicker input inside mobile drawer
        const dateInput = within(drawer).getByPlaceholderText('Select Race Date');
        fireEvent.mouseDown(dateInput);
        fireEvent.click(dateInput);

        // DatePicker dialog should be present in document
        const datePickerModal = screen.getByRole('dialog', { name: /choose a date/i });
        expect(datePickerModal).toBeInTheDocument();

        // Select a date day (buttons carry full accessible dates, e.g. "Thursday, October 15, 2026")
        const day15 = screen.getByRole('button', { name: /October 15/ });
        fireEvent.mouseDown(day15);
        fireEvent.click(day15);

        // Race date in store should have changed and drawer should remain open
        expect(usePlanStore.getState().raceDate?.getDate()).toBe(15);
        expect(screen.getByRole('dialog', { name: /my plan and paces settings/i })).toBeInTheDocument();

        // Type a finish time directly inside the mobile drawer
        // (named by its visible "Finish time" label inside the shared calibration form)
        const timeInput = within(drawer).getByRole('textbox', { name: /finish time/i });
        fireEvent.change(timeInput, { target: { value: '50:00' } });

        // Race finish time in store should have changed and drawer should remain open
        expect(usePlanStore.getState().raceInput?.time).toBe('50:00');
        expect(screen.getByRole('dialog', { name: /my plan and paces settings/i })).toBeInTheDocument();
    });
});
