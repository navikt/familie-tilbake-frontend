import type { UseMutationResult } from '@tanstack/react-query';
import type { RefObject } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';

import { Feil } from '@/api/feil';
import { type FamilieRequest, useHttp } from '@/api/http/HttpProvider';
import { useBehandling } from '@/context/BehandlingContext';
import { useBehandlingState } from '@/context/BehandlingStateContext';
import { hentBehandlingQueryKey } from '@/generated/@tanstack/react-query.gen';
import { behandlingFaktaQueryKey } from '@/generated-new/@tanstack/react-query.gen';
import { type Ressurs, RessursStatus } from '@/typer/ressurs';
import { useStegNavigering } from '@/utils/sider';

const startPåNytt = async (
    request: FamilieRequest,
    behandlingId: string
): Promise<Ressurs<string>> => {
    if (!behandlingId) {
        throw new Feil('Behandling id er påkrevd for å starte på nytt.', 400);
    }
    return await request<void, string>({
        method: 'PUT',
        url: `/familie-tilbake/api/behandling/${behandlingId}/flytt-behandling-til-fakta`,
    });
};

export type StartPåNyttHook = UseMutationResult<Ressurs<string>, Feil, void, unknown> & {
    dialogRef: RefObject<HTMLDialogElement | null>;
    åpneDialog: () => void;
};

export const useStartPåNytt = (): StartPåNyttHook => {
    const { request } = useHttp();
    const { behandlingId } = useBehandling();
    const { nullstillIkkePersisterteKomponenter } = useBehandlingState();
    const navigerTilBehandling = useStegNavigering();
    const queryClient = useQueryClient();
    const dialogRef = useRef<HTMLDialogElement>(null);

    const mutation = useMutation<Ressurs<string>, Feil, void>({
        mutationKey: ['startPåNytt'],
        mutationFn: async () => {
            nullstillIkkePersisterteKomponenter();
            const response = await startPåNytt(request, behandlingId);
            if (response.status === RessursStatus.Suksess) {
                return response;
            }
            const finnesFeilmelding =
                'frontendFeilmelding' in response && response.frontendFeilmelding;
            const finnesHttpStatusKode = 'httpStatusCode' in response;
            throw new Feil(
                finnesFeilmelding
                    ? response.frontendFeilmelding
                    : 'Ukjent feil ved å sette behandling tilbake til fakta.',
                finnesHttpStatusKode && response.httpStatusCode ? response.httpStatusCode : 500,
                'apiFeilmelding' in response ? response.apiFeilmelding?.traceId : undefined
            );
        },
        onSuccess: async (response: Ressurs<string>) => {
            if (response.status === RessursStatus.Suksess) {
                await queryClient.refetchQueries({
                    queryKey: hentBehandlingQueryKey({ path: { behandlingId } }),
                });
                await queryClient.invalidateQueries({
                    queryKey: behandlingFaktaQueryKey({ path: { behandlingId } }),
                });
                navigerTilBehandling();
            }
        },
        onError: () => dialogRef.current?.close(),
    });

    return {
        ...mutation,
        dialogRef,
        åpneDialog: () => dialogRef.current?.showModal(),
    };
};
