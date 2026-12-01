import type { AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';

import { Blob as NodeBlob } from 'node:buffer';
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { BehandlingContext } from '@/context/BehandlingContext';
import { FagsakContext } from '@/context/FagsakContext';
import { client } from '@/generated-new/client.gen';
import { lagBehandling } from '@/testdata/behandlingFactory';
import { lagFagsak } from '@/testdata/fagsakFactory';
import { createTestQueryClient } from '@/testutils/queryTestUtils';

import { SendtBrevinfo } from './SendtBrevinfo';

const opprinneligAdapter: AxiosRequestConfig['adapter'] = client.instance.defaults.adapter;
const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
    data: new Blob(['%PDF-1.7'], { type: 'application/pdf' }),
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
}));

describe('SendtBrevinfo', () => {
    beforeEach(() => {
        vi.stubGlobal('Blob', NodeBlob);
        vi.stubGlobal(
            'URL',
            class extends URL {
                static createObjectURL = vi.fn(() => 'blob:dokument');
                static revokeObjectURL = vi.fn();
            }
        );
        client.instance.defaults.adapter = adapter;
        vi.spyOn(window, 'open').mockReturnValue(window);
    });

    afterEach(() => {
        client.instance.defaults.adapter = opprinneligAdapter;
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    test('skal hente brevet ved første klikk og åpne det igjen uten ny henting', async () => {
        const bruker = userEvent.setup();
        const onClick = vi.fn();
        render(
            <QueryClientProvider client={createTestQueryClient()}>
                <FagsakContext value={lagFagsak()}>
                    <BehandlingContext value={lagBehandling()}>
                        <SendtBrevinfo
                            sendtTid="2025-01-10"
                            journalpostId="123"
                            dokumentId="456"
                            beskrivelse="vedtaksbrev"
                            sporingsklikk={onClick}
                        />
                    </BehandlingContext>
                </FagsakContext>
            </QueryClientProvider>
        );
        const knapp = screen.getByRole('button', {
            name: 'Se brevet: vedtaksbrev (åpnes i ny fane)',
        });

        await bruker.click(knapp);
        await waitFor(() => {
            expect(window.open).toHaveBeenCalledExactlyOnceWith('blob:dokument', '_blank');
        });
        await bruker.click(knapp);

        expect(window.open).toHaveBeenCalledTimes(2);
        expect(adapter).toHaveBeenCalledTimes(1);
        expect(onClick).toHaveBeenCalledTimes(2);
    });
});
