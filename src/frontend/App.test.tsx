import type { AxiosResponse } from 'axios';

import { render, screen, waitFor } from '@testing-library/react';
import { AxiosError } from 'axios';

import { hentInnloggetBruker } from '@/api/saksbehandler';

import { App } from './App';
import * as feilrapportering from './komponenter/error-boundary/rapporterRenderFeil';
import * as header from './komponenter/header/Header';

vi.mock('@/api/saksbehandler', () => ({ hentInnloggetBruker: vi.fn() }));

const lagAxiosFeil = (httpStatus?: number): AxiosError => {
    const feil = new AxiosError('Kall mot /user/profile feilet');
    if (httpStatus !== undefined) {
        feil.response = { status: httpStatus } as AxiosResponse;
    }
    return feil;
};

describe('App - innloggingsstatus', () => {
    test('viser laster mens innlogget bruker hentes', () => {
        vi.mocked(hentInnloggetBruker).mockReturnValue(
            new Promise(() => {
                // Løses aldri, slik at kallet forblir underveis gjennom hele testen.
            })
        );

        render(<App />);

        expect(screen.getByTitle('Laster inn siden')).toBeInTheDocument();
    });

    test('viser appens feilside og rapporterer feil fanget av rotrouteren', async ({
        onTestFinished,
    }) => {
        const routerfeil = new Error('Simulert routerfeil');
        const headerMock = vi.spyOn(header, 'Header').mockImplementation(() => {
            throw routerfeil;
        });
        const rapportering = vi
            .spyOn(feilrapportering, 'rapporterRenderFeil')
            .mockImplementation(() => undefined);
        onTestFinished(() => {
            headerMock.mockRestore();
            rapportering.mockRestore();
        });

        vi.mocked(hentInnloggetBruker).mockResolvedValue({
            displayName: 'Test Saksbehandler',
            email: 'test@example.com',
            firstName: 'Test',
            identifier: 'test',
            lastName: 'Saksbehandler',
            enhet: '0000',
            navIdent: 'T123456',
        });

        render(<App />, { onCaughtError: vi.fn() });

        expect(
            await screen.findByRole('heading', { name: 'Oi, dette fungerte visst ikke' })
        ).toBeInTheDocument();
        expect(rapportering).toHaveBeenCalledExactlyOnceWith(routerfeil, expect.anything());
    });

    test('viser ikke tilgang når sesjonen har utløpt', async () => {
        vi.mocked(hentInnloggetBruker).mockRejectedValue(lagAxiosFeil(401));

        render(<App />);

        await waitFor(() =>
            expect(screen.getByText('Sesjonen din har utløpt')).toBeInTheDocument()
        );
    });

    test('viser serverfeil med statuskode når kallet feiler', async () => {
        vi.mocked(hentInnloggetBruker).mockRejectedValue(lagAxiosFeil(500));

        render(<App />);

        await waitFor(() =>
            expect(screen.getByText('Oi, dette fungerte visst ikke')).toBeInTheDocument()
        );
        expect(screen.getByText('500 Internal Server Error')).toBeInTheDocument();
    });

    test('viser serverfeil uten statuskode ved nettverksfeil', async () => {
        vi.mocked(hentInnloggetBruker).mockRejectedValue(lagAxiosFeil());

        render(<App />);

        await waitFor(() =>
            expect(screen.getByText('Oi, dette fungerte visst ikke')).toBeInTheDocument()
        );
        expect(screen.queryByText(/^Statuskode/)).not.toBeInTheDocument();
    });
});
