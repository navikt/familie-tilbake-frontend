import type { ReactElement, ReactNode } from 'react';
import type { BehandlingsstegsinfoDto, StegEnum } from '@/generated/types.gen';

import { createContext, use, useMemo, useState } from 'react';

import { type UseUlagretEndringerReturn, useUlagretEndringer } from '@/hooks/useUlagretEndringer';
import { erBehandlingAvsluttet } from '@/typer/behandling';
import { SYNLIGE_STEG } from '@/utils/sider';

import { useBehandling } from './BehandlingContext';

export const erStegUtført = (status: string): boolean => {
    return status === 'UTFØRT' || status === 'AUTOUTFØRT';
};

export type BehandlingStateContextType = UseUlagretEndringerReturn & {
    behandlingILesemodus: boolean;
    aktivtSteg: BehandlingsstegsinfoDto | undefined;
    ventegrunn: BehandlingsstegsinfoDto | undefined;
    harKravgrunnlag: boolean;
    actionBarStegtekst: (valgtSteg: StegEnum) => string | undefined;
    erStegBehandlet: (steg: StegEnum) => boolean;
    erStegAutoutført: (steg: StegEnum) => boolean;
    erBehandlingReturnertFraBeslutter: () => boolean;
    harVærtPåFatteVedtakSteget: () => boolean;
    innholdsbredde: number;
    setInnholdsbredde: (bredde: number) => void;
    innholdVenstrePosisjon: number;
    setInnholdVenstrePosisjon: (venstreposisjon: number) => void;
};

export const BehandlingStateContext = createContext<BehandlingStateContextType | undefined>(
    undefined
);

type Props = {
    children: ReactNode;
};

export const BehandlingStateProvider = ({ children }: Props): ReactElement => {
    const behandling = useBehandling();
    const ulagretEndringer = useUlagretEndringer();
    const [innholdsbredde, setInnholdsbredde] = useState<number>(0);
    const [innholdVenstrePosisjon, setInnholdVenstrePosisjon] = useState<number>(0);

    const behandlingILesemodus = useMemo((): boolean => {
        const fatteVedtakErKlarUtenNoenTilbakeførteSteg = behandling.behandlingsstegsinfo.some(
            stegInfo =>
                stegInfo.behandlingssteg === 'FATTE_VEDTAK' &&
                stegInfo.behandlingsstegstatus === 'KLAR' &&
                behandling.behandlingsstegsinfo.every(
                    info => info.behandlingsstegstatus !== 'TILBAKEFØRT'
                )
        );

        return (
            erBehandlingAvsluttet(behandling.status) ||
            behandling.erBehandlingPåVent ||
            behandling.kanEndres === false ||
            behandling.behandlingsstegsinfo.some(
                stegInfo =>
                    stegInfo.behandlingssteg === 'AVSLUTTET' ||
                    (stegInfo.behandlingssteg === 'IVERKSETT_VEDTAK' &&
                        stegInfo.behandlingsstegstatus !== 'TILBAKEFØRT')
            ) ||
            fatteVedtakErKlarUtenNoenTilbakeførteSteg
        );
    }, [behandling]);

    const harKravgrunnlag = useMemo((): boolean => {
        return behandling.behandlingsstegsinfo.some(
            stegInfo => stegInfo.behandlingssteg === 'FAKTA'
        );
    }, [behandling]);

    const aktivtSteg = useMemo((): BehandlingsstegsinfoDto | undefined => {
        if (erBehandlingAvsluttet(behandling.status)) {
            return undefined;
        }
        const steg = behandling.behandlingsstegsinfo.find(
            ({ behandlingsstegstatus }) =>
                behandlingsstegstatus === 'KLAR' ||
                behandlingsstegstatus === 'VENTER' ||
                behandlingsstegstatus === 'TILBAKEFØRT'
        );
        return steg as BehandlingsstegsinfoDto | undefined;
    }, [behandling]);

    const ventegrunn = useMemo((): BehandlingsstegsinfoDto | undefined => {
        if (aktivtSteg?.behandlingsstegstatus === 'VENTER') return aktivtSteg;
        return undefined;
    }, [aktivtSteg]);

    const actionBarStegtekst = (valgtSteg: StegEnum): string | undefined => {
        const antallSynligeSteg = Object.values(SYNLIGE_STEG).filter(({ steg }) => {
            if (
                steg === 'VERGE' ||
                steg === 'BREVMOTTAKER' ||
                (steg === 'FORHÅNDSVARSEL' && !behandling.erNyModell)
            ) {
                return behandling.behandlingsstegsinfo.some(
                    ({ behandlingssteg, behandlingsstegstatus }) =>
                        behandlingssteg === steg && behandlingsstegstatus !== 'TILBAKEFØRT'
                );
            }
            return true;
        });
        const aktivtStegnummer = antallSynligeSteg.findIndex(({ steg }) => steg === valgtSteg) + 1;

        return `Steg ${aktivtStegnummer} av ${antallSynligeSteg.length}`;
    };

    const erStegBehandlet = (steg: StegEnum): boolean => {
        return behandling.behandlingsstegsinfo.some(
            stegInfo =>
                stegInfo.behandlingssteg === steg && erStegUtført(stegInfo.behandlingsstegstatus)
        );
    };

    const erBehandlingReturnertFraBeslutter = (): boolean => {
        const harVærtPåFatteVedtak = behandling.behandlingsstegsinfo.some(
            ({ behandlingssteg }) => behandlingssteg === 'FATTE_VEDTAK'
        );
        const erNoenStegTilbakeført = behandling.behandlingsstegsinfo.some(
            ({ behandlingsstegstatus }) =>
                behandlingsstegstatus === 'AVBRUTT' || behandlingsstegstatus === 'TILBAKEFØRT'
        );

        return harVærtPåFatteVedtak && erNoenStegTilbakeført;
    };

    const erStegAutoutført = (steg: StegEnum): boolean => {
        const behandlingSteg = behandling.behandlingsstegsinfo?.find(
            stegInfo => stegInfo.behandlingssteg === steg
        );
        return !!behandlingSteg && behandlingSteg.behandlingsstegstatus === 'AUTOUTFØRT';
    };

    const harVærtPåFatteVedtakSteget = (): boolean =>
        behandling.behandlingsstegsinfo.some(
            ({ behandlingssteg }) => behandlingssteg === 'FATTE_VEDTAK'
        );

    const contextValue: BehandlingStateContextType = {
        behandlingILesemodus,
        aktivtSteg,
        ventegrunn,
        harKravgrunnlag,
        actionBarStegtekst,
        erStegBehandlet,
        erStegAutoutført,
        erBehandlingReturnertFraBeslutter,
        harVærtPåFatteVedtakSteget,
        innholdsbredde,
        setInnholdsbredde,
        innholdVenstrePosisjon,
        setInnholdVenstrePosisjon,
        ...ulagretEndringer,
    };

    return <BehandlingStateContext value={contextValue}>{children}</BehandlingStateContext>;
};

export const useBehandlingState = (): BehandlingStateContextType => {
    const context = use(BehandlingStateContext);
    if (!context) {
        throw new Error('useBehandlingState må brukes innenfor BehandlingStateProvider');
    }
    return context;
};
