import { RessursStatus } from '@/typer/ressurs';

import { håndterApiRespons } from './axios';

describe('håndterApiRespons', () => {
    test.each([
        [RessursStatus.FunksjonellFeil, 400],
        [RessursStatus.Feilet, 400],
        [RessursStatus.IkkeTilgang, 403],
        [RessursStatus.Feilet, 500],
    ])('Beholder feiltittel, melding og trace-ID ved %s og HTTP %i', (status, httpStatus) => {
        const resultat = håndterApiRespons({
            httpStatus,
            ressurs: {
                data: '',
                frontendFeilmelding: 'Alternativ frontend-feilmelding.',
                melding: 'API-melding.',
                stacktrace: '',
                status,
                tittel: 'API-tittel.',
                traceId: 'spor-123',
            },
        });

        expect(resultat).toMatchObject({
            frontendFeilmelding: 'Alternativ frontend-feilmelding.',
            apiFeilmelding: {
                melding: 'API-melding.',
                tittel: 'API-tittel.',
                traceId: 'spor-123',
            },
            status: httpStatus === 500 ? RessursStatus.ServerFeil : status,
        });
    });

    test('Beholder eldre feilsvar uten trace-ID', () => {
        const resultat = håndterApiRespons({
            ressurs: {
                data: '',
                melding: 'API-melding.',
                stacktrace: '',
                status: RessursStatus.Feilet,
                tittel: 'API-tittel.',
            },
        });

        expect(resultat).toMatchObject({
            apiFeilmelding: { tittel: 'API-tittel.', melding: 'API-melding.' },
            status: RessursStatus.Feilet,
        });
    });
});
