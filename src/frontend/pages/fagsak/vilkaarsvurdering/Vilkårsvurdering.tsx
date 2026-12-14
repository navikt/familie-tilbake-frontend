import type { FC } from 'react';
import type {
    BehandlingLagreVilkaarsvurderingData,
    BehandlingLagreVilkaarsvurderingResponse,
    Vilkaar,
} from '@/generated-new';
import type { Options } from '@/generated-new/client';
import type { Vilkårsperiode } from './typer';

import { BodyShort, Heading, HStack, InlineMessage, VStack } from '@navikt/ds-react';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { useBehandling } from '@/context/BehandlingContext';
import { useBehandlingState } from '@/context/BehandlingStateContext';
import { hentBehandlingQueryKey } from '@/generated/@tanstack/react-query.gen';
import {
    behandlingHentVedtaksresultatQueryKey,
    behandlingLagreVilkaarsvurderingMutation,
    behandlingVilkaarsvurderingOptions,
    behandlingVilkaarsvurderingQueryKey,
} from '@/generated-new/@tanstack/react-query.gen';
import { useActionBar } from '@/hooks/useActionBar';
import { useVisGlobalAlert } from '@/stores/globalAlertStore';
import { formatterDatostring } from '@/utils/dateUtils';
import { useStegNavigering } from '@/utils/sider';

import { StatusTag } from '../StegStatus';
import { usePeriodeIUrl } from './usePeriodeIUrl';
import { utledVurdering } from './utils';
import {
    LAGRE_VILKÅRSVURDERING_MUTATION_KEY,
    VilkårsvurderingDetaljer,
} from './VilkårsvurderingDetaljer';
import { VilkårsvurderingLesedataProvider } from './VilkårsvurderingLesedataContext';
import { VilkårsvurderingPeriodeListe } from './VilkårsvurderingPeriodeListe';

const mapTilVilkårsperioder = (vilkår: Vilkaar): Vilkårsperiode[] =>
    vilkår.vilkårsperioder.map(periode => ({
        id: periode.vilkårsvurdering.id,
        fom: formatterDatostring(periode.vilkårsvurdering.fom),
        tom: formatterDatostring(periode.vilkårsvurdering.tom),
        feilutbetalt: periode.feilutbetaltBeløp,
        vurdering: utledVurdering(periode.vilkårsvurdering.valg),
        resultat: periode.delresultat,
        rettsligGrunnlag: periode.fakta.rettsligGrunnlag,
        tilbakeført: periode.vilkårsvurdering.tilbakeført,
    }));

export const Vilkårsvurdering: FC = () => {
    const { behandlingId } = useBehandling();
    const { actionBarStegtekst } = useBehandlingState();
    const navigerTilForrige = useStegNavigering('FORELDELSE');
    const navigerTilNeste = useStegNavigering('FORESLÅ_VEDTAK');
    const queryClient = useQueryClient();
    const visGlobalAlert = useVisGlobalAlert();
    const [startetPåNytt, setStartetPåNytt] = useState<ReadonlySet<string>>(() => new Set());

    const { data: vilkår } = useSuspenseQuery(
        behandlingVilkaarsvurderingOptions({ path: { behandlingId } })
    );

    const perioder = useMemo(
        () =>
            mapTilVilkårsperioder(vilkår).map(periode =>
                startetPåNytt.has(periode.id)
                    ? { ...periode, vurdering: 'IKKE_VURDERT' as const }
                    : periode
            ),
        [vilkår, startetPåNytt]
    );

    const { valgtPeriode, setValgtPeriodeId } = usePeriodeIUrl(perioder);
    const allePerioderErForeldet =
        perioder.length > 0 && perioder.every(({ vurdering }) => vurdering === 'FORELDET');

    const invalidererVilkårsvurderingOgResultat = (): void => {
        queryClient.invalidateQueries({
            queryKey: behandlingVilkaarsvurderingQueryKey({ path: { behandlingId } }),
        });
        queryClient.invalidateQueries({
            queryKey: behandlingHentVedtaksresultatQueryKey({ path: { behandlingId } }),
        });
    };

    const markerStartetPåNytt = (periodeId: string): void => {
        setStartetPåNytt(forrige => new Set(forrige).add(periodeId));
    };

    queryClient.setMutationDefaults(LAGRE_VILKÅRSVURDERING_MUTATION_KEY, {
        ...behandlingLagreVilkaarsvurderingMutation(),
        onSuccess: async (
            _: BehandlingLagreVilkaarsvurderingResponse,
            { path: { periodeId } }: Options<BehandlingLagreVilkaarsvurderingData>
        ): Promise<void> => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: behandlingVilkaarsvurderingQueryKey({ path: { behandlingId } }),
                }),
                queryClient.invalidateQueries({
                    queryKey: behandlingHentVedtaksresultatQueryKey({ path: { behandlingId } }),
                }),
                queryClient.invalidateQueries({
                    queryKey: hentBehandlingQueryKey({ path: { behandlingId } }),
                }),
            ]);
            setStartetPåNytt(forrige => {
                const neste = new Set(forrige);
                neste.delete(periodeId);
                return neste;
            });
        },
    });

    const håndterNeste = (): void => {
        if (!vilkår.ferdigvurdert) {
            visGlobalAlert({
                title: `Du må vurdere perioden${perioder.length > 1 ? 'e' : ''} og lagre før du kan gå videre`,
                status: 'announcement',
            });
            return;
        }
        navigerTilNeste();
    };

    useActionBar({
        stegtekst: actionBarStegtekst('VILKÅRSVURDERING'),
        forrigeAriaLabel: 'Gå tilbake til foreldelsessteget',
        onForrige: navigerTilForrige,
        nesteAriaLabel: 'Gå videre til vedtakssteget',
        onNeste: håndterNeste,
    });

    return (
        <VStack gap="space-24" className="min-h-0 h-full">
            <HStack className="justify-between" gap="space-8 space-0" align="center">
                <HStack gap="space-0 space-32" align="center">
                    <Heading size="medium">Vilkårsvurdering</Heading>
                    <InlineMessage size="small" status="info">
                        Intern vurdering (ikke synlig i vedtaksbrevet)
                    </InlineMessage>
                </HStack>
                <StatusTag tilbakeført={vilkår.tilbakeført} ferdigvurdert={vilkår.ferdigvurdert} />
            </HStack>
            <div className="flex flex-col ax-md:flex-row min-h-0 h-full gap-4">
                <VilkårsvurderingPeriodeListe
                    perioder={perioder}
                    erUnder4xRettsgebyr={vilkår.erUnder4xRettsgebyr}
                    valgtPeriodeId={valgtPeriode?.id}
                    setValgtPeriodeId={setValgtPeriodeId}
                />
                {valgtPeriode?.vurdering === 'FORELDET' ? (
                    <section
                        className="flex-2 min-h-0 p-4 border rounded-xl border-ax-border-brand-blue-subtle flex items-center justify-center"
                        aria-label={`Vilkårsvurdering for periode ${valgtPeriode.fom} til ${valgtPeriode.tom}`}
                        aria-live="polite"
                    >
                        <VStack gap="space-8" align="center" className="max-w-md text-center">
                            <BodyShort size="small" textColor="subtle">
                                {valgtPeriode.fom}–{valgtPeriode.tom}
                            </BodyShort>
                            <Heading size="small" level="2">
                                Perioden kan ikke vurderes
                            </Heading>
                            <BodyShort textColor="subtle">
                                {allePerioderErForeldet
                                    ? 'Det finnes ingen perioder å vurdere fordi de er foreldet.'
                                    : 'Perioden er foreldet. Velg en annen periode i listen for å fortsette.'}
                            </BodyShort>
                        </VStack>
                    </section>
                ) : valgtPeriode ? (
                    <VilkårsvurderingLesedataProvider
                        momenterSærligeGrunner={vilkår.momenterSærligeGrunner}
                        momenterReduksjonGodTro={vilkår.momenterReduksjonGodTro}
                        erUnder4xRettsgebyr={vilkår.erUnder4xRettsgebyr}
                    >
                        <VilkårsvurderingDetaljer
                            key={valgtPeriode.id}
                            valgtPeriode={valgtPeriode}
                            vilkårsperioder={vilkår.vilkårsperioder}
                            hentVilkårsvurdering={invalidererVilkårsvurderingOgResultat}
                            markerStartetPåNytt={markerStartetPåNytt}
                        />
                    </VilkårsvurderingLesedataProvider>
                ) : null}
            </div>
        </VStack>
    );
};
