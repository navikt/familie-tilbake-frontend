import type { AxiosError } from 'axios';
import type { MouseEvent } from 'react';
import type { DokumentHentDokumentData, DokumentHentDokumentError, Options } from '@/generated-new';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { useBehandling } from '@/context/BehandlingContext';
import { useFagsak } from '@/context/FagsakContext';
import { dokumentHentDokument } from '@/generated-new';
import { client } from '@/generated-new/client.gen';
import { useVisGlobalAlert } from '@/stores/globalAlertStore';
import { lesFeilmeldingFraBlob } from '@/utils/blobFeilmelding';

const DOKUMENT_URL: DokumentHentDokumentData['url'] =
    '/api/v1/dokumenter/journalpost/{journalpostId}/dokument/{dokumentInfoId}';

type ÅpneDokument = {
    href: string;
    henter: boolean;
    åpneDokument: (event?: MouseEvent<HTMLElement>) => void;
};

export const useÅpneDokument = (journalpostId: string, dokumentId: string): ÅpneDokument => {
    const { behandlingId } = useBehandling();
    const { eksternFagsakId } = useFagsak();
    const visGlobalAlert = useVisGlobalAlert();
    const [dokumentUrl, setDokumentUrl] = useState<string>();
    const options = {
        path: { journalpostId, dokumentInfoId: dokumentId },
        headers: {
            'Behandling-Id': behandlingId,
            'Fagsak-Id': eksternFagsakId,
        },
    } satisfies Options<DokumentHentDokumentData>;

    const åpneIFane = (url: string): void => {
        const fane = window.open(url, '_blank');
        if (fane) {
            fane.opener = null;
            return;
        }
        visGlobalAlert({
            title: 'Nettleseren blokkerte den nye fanen',
            message: 'Dokumentet er hentet. Prøv å åpne det igjen.',
            status: 'warning',
        });
    };

    useEffect(() => {
        return (): void => {
            if (dokumentUrl) URL.revokeObjectURL(dokumentUrl);
        };
    }, [dokumentUrl]);

    const hentDokument = useMutation<Blob, AxiosError<DokumentHentDokumentError>>({
        mutationFn: async () => {
            const { data } = await dokumentHentDokument({ ...options, throwOnError: true });
            return data;
        },
        onSuccess: (dokument: Blob) => {
            const url = URL.createObjectURL(dokument);
            setDokumentUrl(url);
            åpneIFane(url);
        },
        onError: async (error: AxiosError<DokumentHentDokumentError>) => {
            const feil = await lesFeilmeldingFraBlob(error);
            visGlobalAlert({
                title: feil?.tittel ?? 'Kunne ikke åpne dokumentet',
                message: feil?.melding ?? 'Prøv igjen senere.',
                status: 'error',
            });
        },
    });

    const åpneDokument = (event?: MouseEvent<HTMLElement>): void => {
        if (dokumentUrl) {
            if (!event) åpneIFane(dokumentUrl);
            return;
        }
        event?.preventDefault();
        if (!hentDokument.isPending) hentDokument.mutate();
    };

    return {
        href: dokumentUrl ?? client.buildUrl({ ...options, url: DOKUMENT_URL }),
        henter: hentDokument.isPending,
        åpneDokument,
    };
};
