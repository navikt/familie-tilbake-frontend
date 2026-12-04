import type { DefaultError } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import type { FC } from 'react';
import type {
    BestillBrevDto,
    ForhåndsvisBrevData,
    ForhåndsvisBrevResponse,
    RessursByte,
} from '@/generated';
import type { Options } from '@/generated/sdk.gen';
import type { IkkeVurdertFormData } from './schema';

import { EyeIcon } from '@navikt/aksel-icons';
import { Button } from '@navikt/ds-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useFormContext } from 'react-hook-form';

import { useBehandling } from '@/context/BehandlingContext';
import { PdfVisningModal } from '@/komponenter/pdf-visning-modal/PdfVisningModal';
import { useVisGlobalAlert } from '@/stores/globalAlertStore';
import { hentTraceId } from '@/utils/httpUtils';
import { Hendelser, Sporingskontekst, sporHendelse } from '@/utils/sporing';

const lagForhåndsvisningBody = (behandlingId: string, fritekst: string): BestillBrevDto => ({
    behandlingId,
    brevmalkode: 'VARSEL',
    fritekst,
});

export const ForhåndsvisVarselbrev: FC = () => {
    const { behandlingId } = useBehandling();
    const { getValues } = useFormContext<IkkeVurdertFormData>();
    const queryClient = useQueryClient();
    const visGlobalAlert = useVisGlobalAlert();
    const [visModal, setVisModal] = useState(false);

    const forhåndsvisning = useMutation<
        ForhåndsvisBrevResponse,
        AxiosError<DefaultError>,
        Options<ForhåndsvisBrevData>
    >({
        mutationKey: ['forhåndsvisBrev'],
    });

    const forhåndsvis = (): void => {
        sporHendelse(Hendelser.KNAPP_KLIKKET, {
            tekst: 'Vis brevet',
            kontekst: Sporingskontekst.Forhåndsvarsel,
            komponentId: 'forhåndsvis-varselbrev',
        });
        const fritekst = getValues('tekstFraSaksbehandler') ?? '';
        const queryKey = ['forhaandsvisBrev', behandlingId, 'VARSEL', fritekst];
        const cachedData = queryClient.getQueryData<RessursByte>(queryKey);

        if (cachedData) {
            setVisModal(true);
            return;
        }

        forhåndsvisning.mutate(
            {
                path: { behandlingId },
                body: lagForhåndsvisningBody(behandlingId, fritekst),
            },
            {
                onSuccess: (data: RessursByte) => {
                    queryClient.setQueryData(queryKey, data);
                    setVisModal(true);
                },
                onError: (error: Error) => {
                    visGlobalAlert({
                        title: 'Kunne ikke forhåndsvise forhåndsvarsel',
                        message: error.message,
                        traceId: hentTraceId(error),
                        status: 'error',
                    });
                },
            }
        );
    };

    const pdfData = forhåndsvisning.data;

    return (
        <>
            <Button
                size="small"
                variant="tertiary"
                icon={<EyeIcon aria-hidden />}
                loading={forhåndsvisning.isPending}
                onClick={forhåndsvis}
            >
                Vis brevet
            </Button>
            {visModal && pdfData && (
                <PdfVisningModal
                    åpen
                    pdfdata={pdfData}
                    onRequestClose={(): void => setVisModal(false)}
                />
            )}
        </>
    );
};
