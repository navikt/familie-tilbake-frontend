/*
 * Flere useEffect-blokker utleder lokal state fra backend-hentet Ressurs<T> (klassisk
 * fetch-pattern). En ordentlig løsning krever migrering av disse kallene til TanStack
 * Query (useQuery) slik at server state håndteres deklarativt uten useEffect-basert
 * synkronisering.
 */

import type { AxiosError } from 'axios';
import type { RefObject } from 'react';
import type { VilkårdsvurderingStegPayload } from '@/typer/api';
import type { VilkårsvurderingResponse } from '@/typer/tilbakekrevingstyper';
import type { PeriodeHandling } from './typer/periodeHandling';
import type { VilkårsvurderingPeriodeSkjemaData } from './typer/vilkårsvurdering';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import createUseContext from 'constate';
import { useEffect, useRef, useState } from 'react';

import { useBehandlingApi } from '@/api/behandling';
import { Feil } from '@/api/feil';
import { useBehandling } from '@/context/BehandlingContext';
import { useBehandlingState } from '@/context/BehandlingStateContext';
import { useFagsak } from '@/context/FagsakContext';
import {
    behandlingHentVedtaksbrevQueryKey,
    behandlingHentVedtaksresultatQueryKey,
} from '@/generated-new/@tanstack/react-query.gen';
import { Aktsomhet, Vilkårsresultat } from '@/kodeverk';
import { byggFeiletRessurs, byggHenterRessurs, type Ressurs, RessursStatus } from '@/typer/ressurs';
import { SkalUnnlates } from '@/typer/tilbakekrevingstyper';
import { sorterFeilutbetaltePerioder } from '@/utils';
import { useStegNavigering } from '@/utils/sider';

export type VilkårsvurderingHook = {
    containerRef: RefObject<HTMLDivElement | null>;
    vilkårsvurdering: Ressurs<VilkårsvurderingResponse> | undefined;
    hentVilkårsvurdering: () => void;
    stegErBehandlet: boolean;
    erAutoutført: boolean | undefined;
    kanIlleggeRenter: boolean;
    skjemaData: VilkårsvurderingPeriodeSkjemaData[];
    oppdaterPeriode: (periode: VilkårsvurderingPeriodeSkjemaData) => void;
    valgtPeriode: VilkårsvurderingPeriodeSkjemaData | undefined;
    settValgtPeriode: (periode: VilkårsvurderingPeriodeSkjemaData | undefined) => void;
    behandletPerioder: VilkårsvurderingPeriodeSkjemaData[];
    navigerTilNeste: () => void;
    navigerTilForrige: () => void;
    valideringsFeilmelding: string | undefined;
    sendInnSkjemaOgNaviger: () => Promise<PeriodeHandling | undefined>;
    sendInnSkjemaMutation: {
        isPending: boolean;
        isError: boolean;
        error: AxiosError | null;
        reset: () => void;
    };
    onSplitPeriode: (periode: VilkårsvurderingPeriodeSkjemaData) => void;
    nestePeriode: (periode: VilkårsvurderingPeriodeSkjemaData) => void;
    forrigePeriode: (periode: VilkårsvurderingPeriodeSkjemaData) => void;
};

const erBehandlet = (periode: VilkårsvurderingPeriodeSkjemaData): boolean => {
    return (
        periode.foreldet ||
        (!!periode.vilkårsvurderingsresultatInfo?.vilkårsvurderingsresultat &&
            !!periode.begrunnelse)
    );
};

const utledValgtPeriode = (
    skjemaPerioder: VilkårsvurderingPeriodeSkjemaData[]
): VilkårsvurderingPeriodeSkjemaData | undefined =>
    skjemaPerioder.find(periode => !erBehandlet(periode)) || skjemaPerioder[0];

const [VilkårsvurderingProvider, useVilkårsvurdering] = createUseContext(() => {
    const { ytelsestype } = useFagsak();
    const behandling = useBehandling();
    const { erStegAutoutført, nullstillIkkePersisterteKomponenter } = useBehandlingState();
    const queryClient = useQueryClient();
    const containerRef = useRef<HTMLDivElement>(null);
    const [vilkårsvurdering, setVilkårsvurdering] = useState<Ressurs<VilkårsvurderingResponse>>();
    const [skjemaData, setSkjemaData] = useState<VilkårsvurderingPeriodeSkjemaData[]>([]);
    const [erAutoutført, setErAutoutført] = useState<boolean>();
    const [valgtPeriode, setValgtPeriode] = useState<VilkårsvurderingPeriodeSkjemaData>();
    const [kanIlleggeRenter, setKanIlleggeRenter] = useState(true);
    const [behandletPerioder, setBehandletPerioder] = useState<VilkårsvurderingPeriodeSkjemaData[]>(
        []
    );
    const [valideringsFeilmelding, setValideringsFeilmelding] = useState<string>();
    const { gjerVilkårsvurderingKall, sendInnVilkårsvurdering } = useBehandlingApi();
    const kanIleggeRenter = !['BARNETRYGD', 'KONTANTSTØTTE'].includes(ytelsestype);

    const navigerTilNeste = useStegNavigering('FORESLÅ_VEDTAK');
    const navigerTilForrige = useStegNavigering('FORELDELSE');

    // biome-ignore lint/correctness/useExhaustiveDependencies: Se på om dette er en bug eller tiltenkt funksjonalitet. Vurder useEffectEvent senere.
    useEffect(() => {
        setErAutoutført(erStegAutoutført('VILKÅRSVURDERING'));
        hentVilkårsvurdering();
        setKanIlleggeRenter(kanIleggeRenter);
    }, [behandling]);

    useEffect(() => {
        if (vilkårsvurdering?.status === RessursStatus.Suksess) {
            const perioder = vilkårsvurdering.data.perioder;
            const sortertePerioder = sorterFeilutbetaltePerioder(perioder);
            const skjemaPerioder = sortertePerioder.map((fuFP, index) => {
                const skjemaPeriode: VilkårsvurderingPeriodeSkjemaData = {
                    index: `idx_fpsd_${index}`,
                    ...fuFP,
                };
                return skjemaPeriode;
            });

            setSkjemaData(skjemaPerioder);

            const valgtVilkårsperiode = utledValgtPeriode(skjemaPerioder);
            if (valgtVilkårsperiode) {
                setValgtPeriode(valgtVilkårsperiode);
            }
        }
    }, [vilkårsvurdering]);

    // biome-ignore lint/correctness/useExhaustiveDependencies: Se på om dette er en bug eller tiltenkt funksjonalitet. Vurder useEffectEvent senere.
    useEffect(() => {
        if (skjemaData) {
            const behandletPerioder = skjemaData.filter(
                periode =>
                    !periode.foreldet &&
                    erBehandlet(periode) &&
                    periode.vilkårsvurderingsresultatInfo?.vilkårsvurderingsresultat !==
                        Vilkårsresultat.Udefinert
            );
            setBehandletPerioder(behandletPerioder);
        }
    }, [valgtPeriode]);

    const hentVilkårsvurdering = (): void => {
        setVilkårsvurdering(byggHenterRessurs());
        gjerVilkårsvurderingKall(behandling.behandlingId)
            .then((hentetVilkårsvurdering: Ressurs<VilkårsvurderingResponse>) => {
                setVilkårsvurdering(hentetVilkårsvurdering);
            })
            .catch(() => {
                setVilkårsvurdering(
                    byggFeiletRessurs(
                        'Ukjent feil ved henting av vilkårsvurdering-perioder for behandling'
                    )
                );
            });
    };

    const oppdaterPeriode = (periode: VilkårsvurderingPeriodeSkjemaData): void => {
        const perioder = skjemaData;
        const index = perioder.findIndex(bfp => bfp.index === periode.index);
        perioder.splice(index, 1, periode);
        setSkjemaData(perioder);
        const førsteUbehandletPeriode = perioder.find(periode => !erBehandlet(periode));
        førsteUbehandletPeriode !== undefined && setValgtPeriode(førsteUbehandletPeriode);
    };

    const scrollTilToppen = (): void => {
        // Finn scroll-containeren (section med overflow-y-auto) og scroll til toppen
        const scrollContainer = containerRef?.current?.closest('[aria-label="Behandlingsinnhold"]');
        if (scrollContainer) {
            scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const nestePeriode = (periode: VilkårsvurderingPeriodeSkjemaData): void => {
        const index = skjemaData.findIndex(bfp => bfp.index === periode.index);
        if (index < skjemaData.length - 1) {
            setValgtPeriode(skjemaData[index + 1]);
        }
        scrollTilToppen();
    };

    const forrigePeriode = (periode: VilkårsvurderingPeriodeSkjemaData): void => {
        const index = skjemaData.findIndex(bfp => bfp.index === periode.index);
        if (index > 0) {
            setValgtPeriode(skjemaData[index - 1]);
        }
        scrollTilToppen();
    };

    const onSplitPeriode = (
        periode: VilkårsvurderingPeriodeSkjemaData,
        nyePerioder: VilkårsvurderingPeriodeSkjemaData[]
    ): void => {
        const perioder = skjemaData;
        const index = perioder.findIndex(bfp => bfp.index === periode.index);
        perioder.splice(index, 1, ...nyePerioder);
        setSkjemaData(perioder);
        setValgtPeriode(nyePerioder[0]);
    };

    const erAllePerioderBehandlet = skjemaData.every(periode => erBehandlet(periode));

    const validererTotaltBeløpMot4Rettsgebyr = (): boolean => {
        if (vilkårsvurdering?.status !== RessursStatus.Suksess) {
            return false; // Skal ikke være mulig, så return false ok
        }
        if (!vilkårsvurdering.data.kanUnnlates4xRettsgebyr) {
            return true;
        }

        const filtrertePerioder = skjemaData
            .filter(({ foreldet }) => !foreldet)
            .filter(
                periode =>
                    periode.vilkårsvurderingsresultatInfo?.vilkårsvurderingsresultat !==
                    Vilkårsresultat.GodTro
            );
        const unnlates4RettsgebyrPerioder = filtrertePerioder.filter(
            ({ vilkårsvurderingsresultatInfo: resultatInfo }) =>
                resultatInfo?.aktsomhet?.aktsomhet === Aktsomhet.Uaktsomt &&
                resultatInfo?.aktsomhet?.unnlates4Rettsgebyr === SkalUnnlates.Unnlates
        );
        if (
            unnlates4RettsgebyrPerioder.length > 0 &&
            unnlates4RettsgebyrPerioder.length !== filtrertePerioder.length
        ) {
            setValideringsFeilmelding(
                'Totalbeløpet kan være under 4 rettsgebyr. Dersom 6.ledd skal anvendes for å frafalle tilbakekrevingen, må denne anvendes likt på alle periodene.'
            );
            return false;
        }
        return true;
    };

    const vilkårsvurderingStegPayload = (
        skjemaData: VilkårsvurderingPeriodeSkjemaData[]
    ): VilkårdsvurderingStegPayload => {
        const ikkeForeldetPerioder = skjemaData.filter(periode => !periode.foreldet);
        const payload: VilkårdsvurderingStegPayload = {
            '@type': 'VILKÅRSVURDERING',
            vilkårsvurderingsperioder: ikkeForeldetPerioder
                .filter(periode => !!periode.begrunnelse)
                .map(periode => {
                    if (!periode.begrunnelse)
                        throw new Feil(
                            `Periode ${periode.periode.fom} til ${periode.periode.tom} må ha en begrunnelse.`,
                            400
                        );
                    const resultat = periode.vilkårsvurderingsresultatInfo;
                    return {
                        periode: periode.periode,
                        begrunnelse: periode.begrunnelse,
                        vilkårsvurderingsresultat:
                            resultat?.vilkårsvurderingsresultat ?? Vilkårsresultat.Udefinert,
                        godTroDto: resultat?.godTro,
                        aktsomhetDto: resultat?.aktsomhet,
                    };
                }),
        };
        return payload;
    };

    const sendInnSkjemaMutation = useMutation<
        PeriodeHandling | undefined,
        Feil,
        { payload: VilkårdsvurderingStegPayload; handling: PeriodeHandling }
    >({
        mutationKey: ['sendInnVilkårsvurdering'],
        mutationFn: async ({
            payload,
            handling,
        }: {
            payload: VilkårdsvurderingStegPayload;
            handling: PeriodeHandling;
        }) => {
            setValideringsFeilmelding(undefined);
            if (!validererTotaltBeløpMot4Rettsgebyr()) {
                return undefined;
            }
            nullstillIkkePersisterteKomponenter();

            const response = await sendInnVilkårsvurdering(behandling.behandlingId, payload);
            if (response.status === RessursStatus.Suksess) {
                return handling;
            }

            const finnesFeilmelding =
                'frontendFeilmelding' in response && response.frontendFeilmelding;
            const finnesHttpStatusKode = 'httpStatusCode' in response;
            throw new Feil(
                finnesFeilmelding
                    ? response.frontendFeilmelding
                    : 'Ukjent feil ved innsending av vilkårsvurdering.',
                finnesHttpStatusKode && response.httpStatusCode ? response.httpStatusCode : 500,
                'apiFeilmelding' in response ? response.apiFeilmelding?.traceId : undefined
            );
        },
        onSettled: async () => {
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: behandlingHentVedtaksresultatQueryKey({
                        path: { behandlingId: behandling.behandlingId },
                    }),
                }),
                queryClient.invalidateQueries({
                    queryKey: behandlingHentVedtaksbrevQueryKey({
                        path: { behandlingId: behandling.behandlingId },
                    }),
                }),
            ]);
        },
    });

    const sendInnSkjemaOgNaviger = async (
        handling: PeriodeHandling
    ): Promise<PeriodeHandling | undefined> => {
        const payload = vilkårsvurderingStegPayload(skjemaData);
        return await sendInnSkjemaMutation.mutateAsync({ payload, handling });
    };

    return {
        containerRef,
        vilkårsvurdering,
        hentVilkårsvurdering,
        erAutoutført,
        kanIlleggeRenter,
        skjemaData,
        oppdaterPeriode,
        valgtPeriode,
        settValgtPeriode: setValgtPeriode,
        behandletPerioder,
        navigerTilNeste,
        navigerTilForrige,
        valideringsFeilmelding,
        sendInnSkjemaOgNaviger,
        sendInnSkjemaMutation,
        onSplitPeriode,
        nestePeriode,
        forrigePeriode,
        erAllePerioderBehandlet,
    };
});

export { useVilkårsvurdering, VilkårsvurderingProvider };
