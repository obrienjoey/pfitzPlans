import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LandingHero } from './LandingHero';
import { usePlanStore } from '../store/usePlanStore';

describe('LandingHero (P0 fold-in)', () => {
    beforeEach(() => {
        localStorage.clear();
        usePlanStore.setState({
            raceInput: null,
            raceDate: null,
            selectedPlanId: 'pfitz_18_55_4th',
        });
    });

    it('starts honest: no preset result is presented as the runner’s own', () => {
        render(<LandingHero />);

        expect(screen.getByTestId('landing-thesis')).toHaveTextContent(/Train from what you’ve run\./);
        expect(screen.getByText('No result entered yet')).toBeInTheDocument();
        // Build is gated on a real entered result — no clicking through on a guess.
        expect(screen.getByRole('button', { name: /build my schedule/i })).toBeDisabled();
        expect(screen.getByText(/enter a recent finish time/i)).toBeInTheDocument();
        // Single plan chooser: no plan <select> in the rail form; the catalogue
        // shares the screen with the sticky decision rail (variant A fold-in).
        expect(screen.queryByLabelText(/^plan$/i)).not.toBeInTheDocument();
        expect(screen.getByTestId('plan-card-pfitz_18_55_4th')).toBeInTheDocument();
        expect(screen.getByText('Your plan')).toBeInTheDocument();
    });

    it('fills the pace band and builds with the suggested date once a result is typed', () => {
        render(<LandingHero />);

        const timeInput = screen.getByRole('textbox', { name: /finish time/i });
        fireEvent.change(timeInput, { target: { value: '48:30' } });

        expect(screen.getByText(/points to a/)).toBeInTheDocument();
        expect(screen.queryByText('No result entered yet')).not.toBeInTheDocument();

        const build = screen.getByRole('button', { name: /build my schedule/i });
        expect(build).not.toBeDisabled();
        fireEvent.click(build);

        // Build applied the labelled suggestion as the race date.
        expect(usePlanStore.getState().raceDate).toBeInstanceOf(Date);
    });
});
