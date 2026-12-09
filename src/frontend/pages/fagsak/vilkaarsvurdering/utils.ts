import type { Unnlatelse, VilkaarsvurderingValg } from '@/generated-new';
import type { Vilkårsperiode, Vurderingsstatus } from './typer';

export const utledVurdering = (valg: VilkaarsvurderingValg): Vurderingsstatus => {
    switch (valg.vurdering) {
        case 'god_tro':
            return 'GOD_TRO';
        case 'forsto_eller_burde_forstått':
            switch (valg.forståelse.forståelse) {
                case 'forsto':
                    return 'FORSTO';
                case 'burdeForstått':
                    return 'BURDE_FORSTÅTT';
                default:
                    return 'IKKE_VURDERT';
            }
        case 'forårsaket_av_mottaker':
            switch (valg.aktsomhet.aktsomhet) {
                case 'uaktsomt':
                    return 'UAKTSOMT';
                case 'grovtUaktsomt':
                    return 'GROVT_UAKTSOMHET';
                case 'forsettlig':
                    return 'FORSETT';
                default:
                    return 'IKKE_VURDERT';
            }
        case 'foreldet':
            return 'FORELDET';
        case 'ikke_vurdert':
        default:
            return 'IKKE_VURDERT';
    }
};

export const erPeriodeVurdert = (vurdering: Vilkårsperiode['vurdering']): boolean =>
    vurdering !== 'IKKE_VURDERT';

const hentUnnlatelse = (valg: VilkaarsvurderingValg): Unnlatelse | undefined => {
    switch (valg.vurdering) {
        case 'forsto_eller_burde_forstått':
            return valg.forståelse.unnlatelse;
        case 'forårsaket_av_mottaker':
            return valg.aktsomhet.aktsomhet === 'uaktsomt' ? valg.aktsomhet.unnlatelse : undefined;
        default:
            return undefined;
    }
};

// `ikkeAktuelt` lagres kun når beløpet var over 4x rettsgebyr da perioden ble vurdert
export const harBlittUnder4xRettsgebyr = (
    valg: VilkaarsvurderingValg,
    erUnder4xRettsgebyr: boolean
): boolean => erUnder4xRettsgebyr && hentUnnlatelse(valg)?.unnlatelse === 'ikkeAktuelt';

/**
 * Finner hvilken periode som skal være valgt som standard.
 * Perioder antas sortert med nyeste nederst (sist i listen).
 * - Velger den første perioden som er tilbakeført pga. nytt kravgrunnlag, slik at
 *   saksbehandler ledes til perioden som krever bekreftelse av tidligere vurdering.
 * - Ellers velges den første (eldste i tid) uvurderte perioden, slik at saksbehandler
 *   ledes til neste periode som mangler vurdering.
 * - Hvis alle perioder er vurdert, velges den nyeste (nederste) perioden.
 */
export const finnStandardValgtPeriode = (
    perioder: Vilkårsperiode[]
): Vilkårsperiode | undefined => {
    if (perioder.length === 0) {
        return undefined;
    }
    const tilbakeført = perioder.find(periode => periode.tilbakeført === 'NyttKravgrunnlag');
    if (tilbakeført) {
        return tilbakeført;
    }
    const uvurderte = perioder.filter(periode => !erPeriodeVurdert(periode.vurdering));
    if (uvurderte.length > 0) {
        return uvurderte[0];
    }
    return perioder.at(-1);
};
