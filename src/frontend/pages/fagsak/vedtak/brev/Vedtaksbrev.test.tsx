import type { RenderResult } from '@testing-library/react';
import type {
    Avsnitt,
    BehandlingOppdaterVedtaksbrevData,
    BrevLagSvgVedtaksbrevData,
    Brevmottaker,
    Options,
    VedtaksbrevData,
    VedtaksbrevRedigerbareData,
} from '@/generated-new';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { vi } from 'vitest';

import { FagsakContext } from '@/context/FagsakContext';
import { behandlingHentDokumentInfoOptions } from '@/generated-new/@tanstack/react-query.gen';
import { behandlingHentDokumentInfo, dokumentHentDokument } from '@/generated-new/sdk.gen';
import { TestBehandlingProvider } from '@/testdata/behandlingContextFactory';
import { lagFagsak } from '@/testdata/fagsakFactory';

import { Vedtaksbrev } from './Vedtaksbrev';

const { lagreVedtaksbrev, lagForhåndsvisning } = vi.hoisted(() => ({
    lagreVedtaksbrev:
        vi.fn<
            (
                options: Options<BehandlingOppdaterVedtaksbrevData>
            ) => Promise<VedtaksbrevRedigerbareData>
        >(),
    lagForhåndsvisning: vi.fn<(options: Options<BrevLagSvgVedtaksbrevData>) => Promise<Blob>>(),
}));

vi.mock('@/generated-new/sdk.gen', async importOriginal => ({
    ...(await importOriginal<typeof import('@/generated-new/sdk.gen')>()),
    behandlingHentDokumentInfo: vi.fn(),
    dokumentHentDokument: vi.fn(),
}));

vi.mock('@/generated-new/@tanstack/react-query.gen', async importOriginal => ({
    ...(await importOriginal<typeof import('@/generated-new/@tanstack/react-query.gen')>()),
    behandlingOppdaterVedtaksbrevMutation: () => ({ mutationFn: lagreVedtaksbrev }),
    brevLagSvgVedtaksbrevMutation: () => ({ mutationFn: lagForhåndsvisning }),
}));

const behandlingHentDokumentInfoMock = vi.mocked(behandlingHentDokumentInfo);
const dokumentHentDokumentMock = vi.mocked(dokumentHentDokument);

const BEHANDLING_ID = 'uuid-1';
const JOURNALPOST_ID = 'jp-123';
const DOKUMENT_ID = 'dok-456';
const EKSTERN_FAGSAK_ID = 'fagsak-789';

const renderVedtaksbrev = (
    vedtaksbrevData: VedtaksbrevData,
    queryClient: QueryClient = new QueryClient(),
    behandlingILesemodus = false
): RenderResult =>
    render(
        <QueryClientProvider client={queryClient}>
            <FagsakContext value={lagFagsak({ eksternFagsakId: EKSTERN_FAGSAK_ID })}>
                <TestBehandlingProvider stateOverrides={{ behandlingILesemodus }}>
                    <Vedtaksbrev vedtaksbrevData={vedtaksbrevData} onSubmit={vitest.fn()} />
                </TestBehandlingProvider>
            </FagsakContext>
        </QueryClientProvider>
    );

const lagQueryClientMedSendtBrev = (): QueryClient => {
    const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
    });
    queryClient.setQueryData(
        behandlingHentDokumentInfoOptions({
            path: { behandlingId: BEHANDLING_ID, dokumentType: 'VEDTAKSBREV' },
        }).queryKey,
        { brevSendt: '2025-01-10', journalpostId: JOURNALPOST_ID, dokumentId: DOKUMENT_ID }
    );
    return queryClient;
};

const standardTextareaDescription = 'Tekstområde med plass til 3000 tegn.';

describe('Vedtaksbrev', () => {
    test('skal kunne redigere hovedavsnittet når brevet ikke har andre avsnitt', () => {
        renderVedtaksbrev(lagVedtaksbrevData({ avsnitt: null }));

        expect(screen.getAllByRole('textbox')).toHaveLength(1);
        expect(screen.getByRole('textbox', { name: 'Du må betale tilbake stønaden' })).toHaveValue(
            'Dette er et hovedavsnitt'
        );
    });

    test('skal vise vedtaksbrevtittel og hovedavsnitt-textarea', () => {
        renderVedtaksbrev(
            lagVedtaksbrevData({
                hovedavsnitt: {
                    tittel: 'Du må betale tilbake stønaden',
                    forklaring: 'Forklaring til hovedavsnitt',
                    hjemler: '22-15',
                    underavsnitt: [
                        {
                            type: 'rentekst',
                            tekst: 'Dette er første avsnitt',
                        },
                        {
                            type: 'rentekst',
                            tekst: 'Dette er andre avsnitt',
                        },
                    ],
                },
            })
        );

        expect(screen.getByRole('heading', { name: 'Lag vedtaksbrev' })).toBeInTheDocument();
        const hovedavsnitt = screen.getByRole('textbox', { name: 'Du må betale tilbake stønaden' });
        expect(hovedavsnitt).toBeInTheDocument();
        expect(hovedavsnitt).toHaveAccessibleDescription(
            `Forklaring til hovedavsnitt ${standardTextareaDescription}`
        );
        expect(hovedavsnitt).toHaveValue('Dette er første avsnitt\n\nDette er andre avsnitt');
    });

    test('skal vise avsnitt-textareas', () => {
        const tredjeAvsnittForklaring =
            'Her viser du til § 22-15 fjerde ledd, hva som kan være særlige grunner, og hvordan vi vurderer disse opp mot de faktiske forholdene i saken.';
        renderVedtaksbrev(
            lagVedtaksbrevData({
                avsnitt: [
                    {
                        id: '1',
                        tittel: 'Perioden 12.02.2025–12.03.2025',
                        forklaring: 'Forklaring til perioden',
                        meldingerTilSaksbehandler: [],
                        underavsnitt: [
                            { type: 'rentekst', tekst: 'Første textarea' },
                            {
                                type: 'påkrevd_begrunnelse',
                                tittel: 'Hvordan har vi kommet frem til at du må betale tilbake?',
                                begrunnelseType: 'SKAL_IKKE_UNNLATES_4_RETTSGEBYR',
                                forklaring: '',
                                meldingerTilSaksbehandler: [],
                                underavsnitt: [{ tekst: 'Andre textarea' }],
                            },
                            {
                                type: 'påkrevd_begrunnelse',
                                tittel: 'Hvorfor har vi ikke redusert beløpet?',
                                begrunnelseType: 'IKKE_REDUSERT_SÆRLIGE_GRUNNER',
                                forklaring: tredjeAvsnittForklaring,
                                meldingerTilSaksbehandler: [],
                                underavsnitt: [{ tekst: 'Tredje textarea' }],
                            },
                        ],
                    } satisfies Avsnitt,
                ],
            })
        );

        const førstePeriodeAvsnitt = screen.getByRole('textbox', {
            name: 'Perioden 12.02.2025–12.03.2025',
        });
        expect(førstePeriodeAvsnitt).toBeInTheDocument();
        expect(førstePeriodeAvsnitt).toHaveAccessibleDescription(
            `Forklaring til perioden ${standardTextareaDescription}`
        );
        expect(førstePeriodeAvsnitt).toHaveValue('Første textarea');

        const andrePeriodeAvsnitt = screen.getByRole('textbox', {
            name: 'Hvordan har vi kommet frem til at du må betale tilbake?',
        });
        expect(andrePeriodeAvsnitt).toBeInTheDocument();
        expect(andrePeriodeAvsnitt).toHaveValue('Andre textarea');

        const tredjePeriodeAvsnitt = screen.getByRole('textbox', {
            name: 'Hvorfor har vi ikke redusert beløpet?',
        });
        expect(tredjePeriodeAvsnitt).toBeInTheDocument();
        expect(tredjePeriodeAvsnitt).toHaveAccessibleDescription(
            `${tredjeAvsnittForklaring} ${standardTextareaDescription}`
        );
        expect(tredjePeriodeAvsnitt).toHaveValue('Tredje textarea');
    });

    test('skal ikke forhåndsvise gammel tekst når lagring oppdaterer sistOppdatert', async () => {
        const vedtaksbrevData = lagVedtaksbrevData();
        const lagretVedtaksbrev = { ...vedtaksbrevData, sistOppdatert: '2024-02-01' };
        lagForhåndsvisning.mockResolvedValue(
            new Blob([JSON.stringify({ page_count: 1, pages: ['<svg/>'] })])
        );
        lagreVedtaksbrev.mockResolvedValue(lagretVedtaksbrev);
        const queryClient = new QueryClient();
        const { rerender } = renderVedtaksbrev(vedtaksbrevData, queryClient);
        const tekstfelt = screen.getByRole('textbox', { name: 'Du må betale tilbake stønaden' });
        const forhåndsvisteTekster = (): unknown[] =>
            lagForhåndsvisning.mock.calls.map(
                ([options]) => options.body?.hovedavsnitt.underavsnitt
            );

        await userEvent.type(tekstfelt, ' endret');
        await waitFor(() => expect(lagreVedtaksbrev).toHaveBeenCalled());

        rerender(
            <QueryClientProvider client={queryClient}>
                <FagsakContext value={lagFagsak({ eksternFagsakId: EKSTERN_FAGSAK_ID })}>
                    <TestBehandlingProvider>
                        <Vedtaksbrev vedtaksbrevData={lagretVedtaksbrev} onSubmit={vitest.fn()} />
                    </TestBehandlingProvider>
                </FagsakContext>
            </QueryClientProvider>
        );

        await userEvent.type(tekstfelt, ' igjen');
        await waitFor(() => expect(lagForhåndsvisning).toHaveBeenCalledTimes(3));

        expect(forhåndsvisteTekster()).toEqual([
            [{ type: 'rentekst', tekst: 'Dette er et hovedavsnitt' }],
            [{ type: 'rentekst', tekst: 'Dette er et hovedavsnitt endret' }],
            [{ type: 'rentekst', tekst: 'Dette er et hovedavsnitt endret igjen' }],
        ]);
    });

    describe('sendt vedtaksbrev', () => {
        beforeEach(() => {
            dokumentHentDokumentMock.mockReset();
            behandlingHentDokumentInfoMock.mockReset();
        });

        test('skal vise knapp for brevet uten å hente det før knappen brukes', () => {
            renderVedtaksbrev(lagVedtaksbrevData(), lagQueryClientMedSendtBrev(), true);

            expect(
                screen.getByRole('button', { name: 'Se brevet: vedtaksbrev (åpnes i ny fane)' })
            ).toBeInTheDocument();
            expect(
                screen.queryByRole('heading', { name: 'Lag vedtaksbrev' })
            ).not.toBeInTheDocument();
            expect(dokumentHentDokumentMock).not.toHaveBeenCalled();
        });

        test('skal vise feilmelding når dokumentinformasjonen ikke kan hentes', async () => {
            behandlingHentDokumentInfoMock.mockRejectedValue({
                response: {
                    data: { melding: 'Fant ikke vedtaksbrevet.', traceId: 'spor-123' },
                },
            });

            renderVedtaksbrev(
                lagVedtaksbrevData(),
                new QueryClient({ defaultOptions: { queries: { retry: false } } }),
                true
            );

            expect(
                await screen.findByText('Kunne ikke hente det sendte vedtaksbrevet')
            ).toBeInTheDocument();
            expect(screen.getByText('Fant ikke vedtaksbrevet.')).toBeInTheDocument();
            expect(screen.getByText('ID: spor-123')).toBeInTheDocument();
            expect(screen.queryByRole('button', { name: /Se brevet/ })).not.toBeInTheDocument();
        });
    });
});

const lagVedtaksbrevData = (overrides?: Partial<VedtaksbrevData>): VedtaksbrevData => {
    return {
        hovedavsnitt: {
            tittel: 'Du må betale tilbake stønaden',
            forklaring: 'Forklaring til hovedavsnitt',
            hjemler: '22-15',
            underavsnitt: [
                {
                    type: 'rentekst',
                    tekst: 'Dette er et hovedavsnitt',
                },
            ],
        },
        avsnitt: [],
        ...overrides,
        sistOppdatert: '2024-01-01',
        brevGjelder: {
            navn: 'Ola Nordmann',
            personIdent: '12345678910',
        } satisfies Brevmottaker,
        sendtDato: '2024-01-02',
        ytelse: {
            url: 'nav.no/tilleggsstønad',
            ubestemtEntall: 'tilleggstønad',
            bestemtEntall: 'tilleggstønaden',
        } satisfies VedtaksbrevData['ytelse'],
        signatur: {
            enhetNavn: 'Nav Oslo',
            ansvarligSaksbehandler: 'Ola Nordmann',
            besluttendeSaksbehandler: 'Kari Nordmann',
        } satisfies VedtaksbrevData['signatur'],
        oppsummeringstabell: {
            beregnerSkatt: false,
            perioder: [],
            sumFeilutbetaltBeløp: '0',
            sumTilbakekrevesBeløpEtterSkatt: '0',
        },
        bunntekster: [],
        saksnummer: '123456',
    };
};
