import type { AxiosError } from 'axios';
import type { FC } from 'react';
import type { SubmitHandler } from 'react-hook-form';
import type { BehandlingForeslaaVedtakError } from '@/generated-new';
import type { VedtaksbrevFormData } from './brev/schema';

import { Heading, InlineMessage, Tag, Tooltip, VStack } from '@navikt/ds-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useBehandling } from '@/context/BehandlingContext';
import { useBehandlingState } from '@/context/BehandlingStateContext';
import { hentBehandlingQueryKey } from '@/generated/@tanstack/react-query.gen';
import {
    behandlingForeslaaVedtakMutation,
    behandlingHentVedtaksbrevOptions,
    behandlingHentVedtaksresultatOptions,
} from '@/generated-new/@tanstack/react-query.gen';
import { useActionBar } from '@/hooks/useActionBar';
import { TraceId } from '@/komponenter/feil/TraceId';
import { useVisGlobalAlert } from '@/stores/globalAlertStore';
import { useStegNavigering } from '@/utils/sider';

import { Vedtaksbrev } from './brev/Vedtaksbrev';
import { VedtaksbrevSkeleton } from './brev/VedtaksbrevSkeleton';
import { VEDTAKSBREV_FORM_ID } from './brev/VedtaksbrevSkjema';
import { Vedtakstabell } from './Vedtakstabell';
import { VedtakstabellSkeleton } from './VedtakstabellSkeleton';
import { vedtaksresultater, vedtaksresultatFarger } from './vedtaksresultat';

export const Vedtak: FC = () => {
    const { behandlingId } = useBehandling();
    const { actionBarStegtekst, behandlingILesemodus } = useBehandlingState();
    const navigerTilForrige = useStegNavigering('VILKÅRSVURDERING');
    const queryClient = useQueryClient();
    const visGlobalAlert = useVisGlobalAlert();

    const {
        data: vedtaksbrevData,
        isError: erVedtaksbrevFeil,
        isPending: lasterVedtaksbrev,
        error: vedtaksbrevFeil,
    } = useQuery({
        ...behandlingHentVedtaksbrevOptions({ path: { behandlingId } }),
        staleTime: 0,
        gcTime: 0,
    });

    const {
        data: beregningsresultat,
        isError: erVedtaksresultatFeil,
        isPending: lasterVedtaksresultat,
        error: vedtaksresultatFeil,
    } = useQuery(behandlingHentVedtaksresultatOptions({ path: { behandlingId } }));

    const foreslåVedtak = useMutation({
        ...behandlingForeslaaVedtakMutation(),
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: hentBehandlingQueryKey({ path: { behandlingId } }),
            });
            visGlobalAlert({
                title: 'Sendt til godkjenning',
                status: 'success',
            });
        },
        onError: (error: AxiosError<BehandlingForeslaaVedtakError>) => {
            visGlobalAlert({
                title: error.response?.data?.tittel ?? 'Kunne ikke sende til godkjenning',
                message: error.response?.data?.melding,
                traceId: error.response?.data?.traceId,
                status: 'error',
            });
        },
    });

    const onSubmit: SubmitHandler<VedtaksbrevFormData> = () => {
        foreslåVedtak.mutate({ path: { behandlingId } });
    };

    const fellesActionBarConfig = {
        type: 'submit' as const,
        formId: VEDTAKSBREV_FORM_ID,
        stegtekst: actionBarStegtekst('FORESLÅ_VEDTAK'),
        forrigeAriaLabel: 'Gå tilbake til vilkårsvurderingssteget',
        onForrige: navigerTilForrige,
        isLoading: foreslåVedtak.isPending,
    };

    useActionBar(
        behandlingILesemodus
            ? {
                  ...fellesActionBarConfig,
                  skjulNeste: true,
              }
            : {
                  ...fellesActionBarConfig,
                  nesteTekst: 'Send til godkjenning',
                  nesteAriaLabel: 'Send til godkjenning hos beslutter',
              }
    );

    return (
        <VStack gap="space-24">
            <section className="flex flex-row justify-between items-center">
                <Heading size="medium">Vedtak</Heading>
                {beregningsresultat && (
                    <Tooltip
                        content={`Resultat: ${vedtaksresultater[beregningsresultat.vedtaksresultat]}`}
                    >
                        <Tag
                            data-color={vedtaksresultatFarger[beregningsresultat.vedtaksresultat]}
                            variant="moderate"
                        >
                            {vedtaksresultater[beregningsresultat.vedtaksresultat]}
                        </Tag>
                    </Tooltip>
                )}
            </section>
            {erVedtaksresultatFeil ? (
                <VStack gap="space-8">
                    <InlineMessage size="small" status="error">
                        Kunne ikke hente vedtaksresultat. Prøv å laste siden på nytt.
                    </InlineMessage>
                    <TraceId traceId={vedtaksresultatFeil?.response?.data?.traceId} />
                </VStack>
            ) : lasterVedtaksresultat ? (
                <VedtakstabellSkeleton />
            ) : (
                beregningsresultat && <Vedtakstabell beregningsresultat={beregningsresultat} />
            )}
            {erVedtaksbrevFeil ? (
                <VStack gap="space-8">
                    <InlineMessage size="small" status="error">
                        Kunne ikke hente vedtaksbrevdata. Prøv å laste siden på nytt.
                    </InlineMessage>
                    <TraceId traceId={vedtaksbrevFeil?.response?.data?.traceId} />
                </VStack>
            ) : lasterVedtaksbrev ? (
                <VedtaksbrevSkeleton />
            ) : (
                vedtaksbrevData && (
                    <Vedtaksbrev vedtaksbrevData={vedtaksbrevData} onSubmit={onSubmit} />
                )
            )}
        </VStack>
    );
};
