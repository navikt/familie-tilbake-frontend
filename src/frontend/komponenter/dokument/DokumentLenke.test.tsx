import type { AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import { Blob as NodeBlob } from 'node:buffer';
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { AxiosError } from 'axios';

import { BehandlingContext } from '@/context/BehandlingContext';
import { FagsakContext } from '@/context/FagsakContext';
import { client } from '@/generated-new/client.gen';
import { useGlobalAlertStore } from '@/stores/globalAlertStore';
import { lagBehandling } from '@/testdata/behandlingFactory';
import { lagFagsak } from '@/testdata/fagsakFactory';
import { createTestQueryClient } from '@/testutils/queryTestUtils';

import { DokumentLenke } from './DokumentLenke';

const opprinneligAdapter: AxiosRequestConfig['adapter'] = client.instance.defaults.adapter;
const opprinneligÅpner: unknown = window.opener;
const opprettUrl = vi.fn(() => 'blob:dokument');
const frigjørUrl = vi.fn();
const dokumentrespons = (config: InternalAxiosRequestConfig): AxiosResponse<Blob> => ({
    data: new Blob(['%PDF-1.7'], { type: 'application/pdf' }),
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
});
const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => dokumentrespons(config));

const renderDokument = (): ReturnType<typeof render> => {
    return render(
        <QueryClientProvider client={createTestQueryClient()}>
            <FagsakContext value={lagFagsak({ eksternFagsakId: 'fagsak-1' })}>
                <BehandlingContext value={lagBehandling({ behandlingId: 'behandling-1' })}>
                    <DokumentLenke
                        journalpostId="123"
                        dokumentId="456"
                        beskrivelse="Varsel sendt"
                        sporingsklikk={vi.fn()}
                    >
                        Åpne dokument
                    </DokumentLenke>
                </BehandlingContext>
            </FagsakContext>
        </QueryClientProvider>
    );
};

const dokumentlenke = (): HTMLElement => screen.getByRole('link', { name: /Åpne dokument/ });

const holdIgjenDokumentet = (): (() => void) => {
    const ventende = Promise.withResolvers<AxiosResponse<Blob>>();
    adapter.mockReturnValueOnce(ventende.promise);
    return () => ventende.resolve(dokumentrespons(adapter.mock.calls[0][0]));
};

describe('DokumentLenke', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.stubGlobal('Blob', NodeBlob);
        vi.stubGlobal(
            'URL',
            class extends URL {
                static createObjectURL = opprettUrl;
                static revokeObjectURL = frigjørUrl;
            }
        );
        adapter.mockImplementation(async config => dokumentrespons(config));
        client.instance.defaults.adapter = adapter;
        vi.spyOn(window, 'open').mockReturnValue(window);
        useGlobalAlertStore.setState({ alerts: [] });
    });

    afterEach(() => {
        client.instance.defaults.adapter = opprinneligAdapter;
        window.opener = opprinneligÅpner;
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
        useGlobalAlertStore.setState({ alerts: [] });
    });

    test('skal hente PDF-en og åpne den i en ny fane når lenken klikkes', async () => {
        const bruker = userEvent.setup();
        renderDokument();
        expect(window.open).not.toHaveBeenCalled();

        await bruker.click(dokumentlenke());

        await waitFor(() => {
            expect(window.open).toHaveBeenCalledExactlyOnceWith('blob:dokument', '_blank');
        });
        expect(adapter).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({
                url: '/familie-tilbake/api/v1/dokumenter/journalpost/123/dokument/456',
                responseType: 'blob',
                headers: expect.objectContaining({
                    'Behandling-Id': 'behandling-1',
                    'Fagsak-Id': 'fagsak-1',
                }),
            })
        );
        expect(opprettUrl).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ type: 'application/pdf' })
        );
        expect(dokumentlenke()).toHaveAttribute('href', 'blob:dokument');
        expect(useGlobalAlertStore.getState().alerts).toEqual([]);
    });

    test('skal vise at dokumentet hentes og vente med å åpne fanen til PDF-en er klar', async () => {
        const bruker = userEvent.setup();
        const svarMedDokument = holdIgjenDokumentet();
        renderDokument();

        await bruker.click(dokumentlenke());

        expect(screen.getByTitle('Henter dokument')).toBeInTheDocument();
        expect(window.open).not.toHaveBeenCalled();

        svarMedDokument();

        await waitFor(() => expect(window.open).toHaveBeenCalledOnce());
        expect(screen.queryByTitle('Henter dokument')).not.toBeInTheDocument();
    });

    test('skal bare hente dokumentet én gang når lenken klikkes flere ganger mens det hentes', async () => {
        const bruker = userEvent.setup();
        const svarMedDokument = holdIgjenDokumentet();
        renderDokument();

        await bruker.click(dokumentlenke());
        await bruker.click(dokumentlenke());
        svarMedDokument();

        await waitFor(() => expect(window.open).toHaveBeenCalledOnce());
        expect(adapter).toHaveBeenCalledOnce();
    });

    test('skal frigjøre PDF-en fra minnet når lenken fjernes', async () => {
        const bruker = userEvent.setup();
        const { unmount } = renderDokument();
        await bruker.click(dokumentlenke());
        await waitFor(() => expect(window.open).toHaveBeenCalledOnce());
        expect(frigjørUrl).not.toHaveBeenCalled();

        unmount();

        expect(frigjørUrl).toHaveBeenCalledExactlyOnceWith('blob:dokument');
    });

    test('skal bare vise hentetilstand på lenken som ble brukt når flere lenker peker på samme dokument', async () => {
        const bruker = userEvent.setup();
        const ventende = Promise.withResolvers<AxiosResponse<Blob>>();
        adapter.mockReturnValueOnce(ventende.promise);
        render(
            <QueryClientProvider client={createTestQueryClient()}>
                <FagsakContext value={lagFagsak({ eksternFagsakId: 'fagsak-1' })}>
                    <BehandlingContext value={lagBehandling({ behandlingId: 'behandling-1' })}>
                        <DokumentLenke
                            journalpostId="123"
                            dokumentId="456"
                            beskrivelse="Brev sendt"
                            sporingsklikk={vi.fn()}
                        >
                            Åpne dokument
                        </DokumentLenke>
                        <DokumentLenke
                            journalpostId="123"
                            dokumentId="456"
                            beskrivelse="Brev journalført"
                            sporingsklikk={vi.fn()}
                        >
                            Åpne dokument
                        </DokumentLenke>
                    </BehandlingContext>
                </FagsakContext>
            </QueryClientProvider>
        );
        const brukt = screen.getByRole('link', { name: /Brev sendt/ });
        const annen = screen.getByRole('link', { name: /Brev journalført/ });

        await bruker.click(brukt);

        expect(brukt).toHaveAttribute('aria-busy', 'true');
        expect(annen).toHaveAttribute('aria-busy', 'false');
        expect(screen.getAllByTitle('Henter dokument')).toHaveLength(1);
        ventende.resolve(dokumentrespons(adapter.mock.calls[0][0]));
        await waitFor(() => expect(brukt).toHaveAttribute('aria-busy', 'false'));
    });

    test.each([403, 500])(
        'skal vise tittel og melding i globalAlert uten å åpne en fane ved HTTP %i',
        async status => {
            const bruker = userEvent.setup();
            const feil = {
                tittel: 'Du har ikke tilgang',
                melding: 'Tilgang til dokumentet ble avvist.',
            };
            adapter.mockImplementationOnce(async config => {
                throw new AxiosError('Kallet feilet', undefined, config, undefined, {
                    ...dokumentrespons(config),
                    status,
                    data: new Blob([JSON.stringify(feil)], { type: 'application/json' }),
                });
            });
            renderDokument();

            await bruker.click(screen.getByRole('link', { name: /Åpne dokument/ }));

            await waitFor(() => {
                expect(useGlobalAlertStore.getState().alerts).toMatchObject([
                    { title: feil.tittel, message: feil.melding, status: 'error' },
                ]);
            });
            expect(window.open).not.toHaveBeenCalled();
            expect(opprettUrl).not.toHaveBeenCalled();
        }
    );

    test('skal beholde PDF-lenken og vise varsel hvis nettleseren blokkerer fanen', async () => {
        const bruker = userEvent.setup();
        vi.mocked(window.open).mockReturnValue(null);
        renderDokument();

        await bruker.click(screen.getByRole('link', { name: /Åpne dokument/ }));

        await waitFor(() => {
            expect(useGlobalAlertStore.getState().alerts).toMatchObject([
                { title: 'Nettleseren blokkerte den nye fanen', status: 'warning' },
            ]);
        });
        expect(screen.getByRole('link', { name: /Åpne dokument/ })).toHaveAttribute(
            'href',
            'blob:dokument'
        );
    });
});
