import type { FC, ReactNode } from 'react';
import type { Http } from '@/api/http/HttpProvider';

import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';

import { Feil } from '@/api/feil';
import { FagsakContext } from '@/context/FagsakContext';
import { TestBehandlingProvider } from '@/testdata/behandlingContextFactory';
import { lagBehandling } from '@/testdata/behandlingFactory';
import { lagFagsak } from '@/testdata/fagsakFactory';
import { createTestQueryClient } from '@/testutils/queryTestUtils';
import { RessursStatus } from '@/typer/ressurs';

import { useStartPåNytt } from './useStartPåNytt';

const mockRequest = vi.fn();
const behandlingId = '123';

vi.mock('@/api/http/HttpProvider', () => ({
    useHttp: (): Http => ({
        systemetLaster: () => false,
        request: mockRequest,
    }),
}));

type WrapperProps = {
    children: ReactNode;
};

const wrapper: FC<WrapperProps> = ({ children }: WrapperProps) => (
    <QueryClientProvider client={createTestQueryClient()}>
        <MemoryRouter>
            <FagsakContext value={lagFagsak()}>
                <TestBehandlingProvider behandling={lagBehandling({ behandlingId })}>
                    {children}
                </TestBehandlingProvider>
            </FagsakContext>
        </MemoryRouter>
    </QueryClientProvider>
);

describe('useStartPåNytt', () => {
    test('Burde håndtere tilbakestilling til fakta med status suksess', async () => {
        mockRequest.mockResolvedValueOnce({
            status: RessursStatus.Suksess,
            data: 'Behandlingen ble tilbakestilt til fakta',
        });

        const { result } = renderHook(() => useStartPåNytt(), { wrapper });

        const response = await result.current.mutateAsync();

        expect(mockRequest).toHaveBeenCalledWith({
            method: 'PUT',
            url: `/familie-tilbake/api/behandling/${behandlingId}/flytt-behandling-til-fakta`,
        });
        expect(response.status).toBe(RessursStatus.Suksess);
        if (response.status === RessursStatus.Suksess) {
            expect(response.data).toBe('Behandlingen ble tilbakestilt til fakta');
        }
    });

    test('Burde håndtere 403 Forbidden', async () => {
        const mockFrontendFeilmelding =
            'Du har rollen BESLUTTER og trenger rollen FORVALTER for å utføre denne handlingen.';
        const httpStatusCode = 403;
        mockRequest.mockResolvedValueOnce({
            status: RessursStatus.Feilet,
            frontendFeilmelding: mockFrontendFeilmelding,
            httpStatusCode,
        });

        const { result } = renderHook(() => useStartPåNytt(), { wrapper });

        await expect(result.current.mutateAsync()).rejects.toEqual(
            new Feil(mockFrontendFeilmelding, httpStatusCode)
        );

        expect(mockRequest).toHaveBeenCalled();
    });

    test('Burde håndtere uten frontendFeilmelding og httpStatusCode', async () => {
        mockRequest.mockResolvedValueOnce({
            status: RessursStatus.Feilet,
            frontendFeilmelding: '',
        });

        const { result } = renderHook(() => useStartPåNytt(), { wrapper });

        await expect(result.current.mutateAsync()).rejects.toEqual(
            new Feil('Ukjent feil ved å sette behandling tilbake til fakta.', 500)
        );
        expect(mockRequest).toHaveBeenCalled();
    });

    test('Beholder trace-ID når API-feilen pakkes inn for feilmodalen', async () => {
        mockRequest.mockResolvedValueOnce({
            status: RessursStatus.Feilet,
            frontendFeilmelding: 'Kunne ikke starte på nytt.',
            apiFeilmelding: {
                tittel: 'Lagring feilet',
                melding: 'Kunne ikke starte på nytt.',
                traceId: 'spor-123',
            },
            httpStatusCode: 500,
        });
        const { result } = renderHook(() => useStartPåNytt(), { wrapper });

        await expect(result.current.mutateAsync()).rejects.toMatchObject({
            traceId: 'spor-123',
            status: 500,
        });
    });
});
