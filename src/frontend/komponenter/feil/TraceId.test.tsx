import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { FixedAlert } from '@/komponenter/fixedAlert/FixedAlert';

import { TraceId } from './TraceId';

describe('TraceId', () => {
    test('viser og kopierer trace-ID i feilvarsler, også uten meldingstekst', async () => {
        const user = userEvent.setup();
        render(
            <FixedAlert status="error" title="Lagring feilet" traceId="spor-123">
                {undefined}
            </FixedAlert>
        );

        expect(screen.getByText('ID: spor-123')).toBeInTheDocument();
        expect(
            screen.getByText('Oppgi denne ID-en når du melder feil i porten.')
        ).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Kopier ID-en' }));

        expect(await navigator.clipboard.readText()).toBe('spor-123');
    });

    test.each([undefined, '', '   '])('skjuler manglende eller tom trace-ID (%s)', traceId => {
        render(<TraceId traceId={traceId} />);

        expect(screen.queryByText(/ID:/)).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Kopier ID-en' })).not.toBeInTheDocument();
        expect(screen.queryByText(/Oppgi denne ID-en/)).not.toBeInTheDocument();
    });
});
