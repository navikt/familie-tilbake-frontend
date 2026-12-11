import type { VilkaarsvurderingValg } from '@/generated-new';
import type { Vilkårsperiode } from './typer';

import { erPeriodeVurdert, finnStandardValgtPeriode, utledVurdering } from './utils';

const godTro: VilkaarsvurderingValg = {
    vurdering: 'god_tro',
    begrunnelse: 'Mottaker var i god tro',
    beløpIBehold: {
        belopIBehold: 'ingenting',
        begrunnelse: 'Hele beløpet er forbrukt',
    },
};
const forsto: VilkaarsvurderingValg = {
    vurdering: 'forsto_eller_burde_forstått',
    forståelse: {
        forståelse: 'forsto',
        begrunnelse: 'Mottaker forsto',
        unnlatelse: {
            unnlatelse: 'skalUnnlates',
            begrunnelse: 'Tilbakekreving skal unnlates',
        },
    },
};
const burdeForstått: VilkaarsvurderingValg = {
    vurdering: 'forsto_eller_burde_forstått',
    forståelse: {
        forståelse: 'burdeForstått',
        begrunnelse: 'Mottaker burde forstått',
        unnlatelse: {
            unnlatelse: 'skalUnnlates',
            begrunnelse: 'Tilbakekreving skal unnlates',
        },
    },
};

const uaktsomt: VilkaarsvurderingValg = {
    vurdering: 'forårsaket_av_mottaker',
    aktsomhet: {
        aktsomhet: 'uaktsomt',
        begrunnelse: 'Mottaker handlet uaktsomt',
        unnlatelse: {
            unnlatelse: 'skalUnnlates',
            begrunnelse: 'Tilbakekreving skal unnlates',
        },
    },
};
const grovtUaktsomt: VilkaarsvurderingValg = {
    vurdering: 'forårsaket_av_mottaker',
    aktsomhet: {
        aktsomhet: 'grovtUaktsomt',
        begrunnelse: 'Mottaker handlet grovt uaktsomt',
        erDetSærligeGrunner: {
            erDetReduksjonÅrsaker: 'nei',
            særligeGrunnerMot: [],
            begrunnelse: 'Ingen særlige grunner',
            annetBegrunnelse: null,
        },
    },
};
const forsettlig: VilkaarsvurderingValg = {
    vurdering: 'forårsaket_av_mottaker',
    aktsomhet: {
        aktsomhet: 'forsettlig',
        begrunnelse: 'Mottaker handlet forsettlig',
    },
};
const ikkeVurdert: VilkaarsvurderingValg = { vurdering: 'ikke_vurdert' };

const lagPeriode = (overstyr: Partial<Vilkårsperiode> = {}): Vilkårsperiode => ({
    id: 'periode',
    fom: '01.01.2024',
    tom: '31.01.2024',
    feilutbetalt: 1000,
    vurdering: 'IKKE_VURDERT',
    resultat: 'FULL_TILBAKEKREVING',
    rettsligGrunnlag: [],
    ...overstyr,
});

describe('Vilkårsvurdering - utils', () => {
    describe('utledVurdering', () => {
        test('burde utlede GOD_TRO', () => {
            expect(utledVurdering(godTro)).toBe('GOD_TRO');
        });

        test('burde utlede FORSTO når mottaker forsto', () => {
            expect(utledVurdering(forsto)).toBe('FORSTO');
        });

        test('burde utlede BURDE_FORSTÅTT når mottaker burde forstått', () => {
            expect(utledVurdering(burdeForstått)).toBe('BURDE_FORSTÅTT');
        });

        test('burde utlede UAKTSOMT for forårsaket av mottaker med uaktsomhet', () => {
            expect(utledVurdering(uaktsomt)).toBe('UAKTSOMT');
        });

        test('burde utlede GROVT_UAKTSOMHET for grov uaktsomhet', () => {
            expect(utledVurdering(grovtUaktsomt)).toBe('GROVT_UAKTSOMHET');
        });

        test('burde utlede FORSETT for forsettlig', () => {
            expect(utledVurdering(forsettlig)).toBe('FORSETT');
        });

        test('burde utlede IKKE_VURDERT når valg ikke er vurdert', () => {
            expect(utledVurdering(ikkeVurdert)).toBe('IKKE_VURDERT');
        });

        test('burde utlede FORELDET når perioden er foreldet', () => {
            expect(utledVurdering({ vurdering: 'foreldet' })).toBe('FORELDET');
        });
    });

    describe('erPeriodeVurdert', () => {
        test('burde være true for en vurdert periode', () => {
            expect(erPeriodeVurdert(lagPeriode({ vurdering: 'GOD_TRO' }).vurdering)).toBe(true);
        });

        test('burde være false for en uvurdert periode', () => {
            expect(erPeriodeVurdert(lagPeriode({ vurdering: 'IKKE_VURDERT' }).vurdering)).toBe(
                false
            );
        });

        test('burde være true for en foreldet periode', () => {
            expect(erPeriodeVurdert('FORELDET')).toBe(true);
        });
    });

    describe('finnStandardValgtPeriode', () => {
        test('burde returnere undefined for tom liste', () => {
            expect(finnStandardValgtPeriode([])).toBeUndefined();
        });

        test('burde velge den eneste uvurderte perioden', () => {
            const perioder = [lagPeriode({ id: 'eneste', vurdering: 'IKKE_VURDERT' })];

            expect(finnStandardValgtPeriode(perioder)?.id).toBe('eneste');
        });

        test('burde velge den eldste uvurderte perioden når flere er uvurdert', () => {
            const perioder = [
                lagPeriode({ id: 'mars', vurdering: 'IKKE_VURDERT' }),
                lagPeriode({ id: 'april', vurdering: 'IKKE_VURDERT' }),
                lagPeriode({ id: 'mai', vurdering: 'IKKE_VURDERT' }),
            ];

            expect(finnStandardValgtPeriode(perioder)?.id).toBe('mars');
        });

        test('burde velge den eldste uvurderte perioden selv om nyere perioder er vurdert', () => {
            const perioder = [
                lagPeriode({ id: 'mars', vurdering: 'IKKE_VURDERT' }),
                lagPeriode({ id: 'april', vurdering: 'IKKE_VURDERT' }),
                lagPeriode({ id: 'mai', vurdering: 'GOD_TRO' }),
            ];

            expect(finnStandardValgtPeriode(perioder)?.id).toBe('mars');
        });

        test('burde hoppe over uvurderte perioder som er eldre enn en vurdert periode i midten', () => {
            const perioder = [
                lagPeriode({ id: 'mars', vurdering: 'GOD_TRO' }),
                lagPeriode({ id: 'april', vurdering: 'IKKE_VURDERT' }),
                lagPeriode({ id: 'mai', vurdering: 'IKKE_VURDERT' }),
            ];

            expect(finnStandardValgtPeriode(perioder)?.id).toBe('april');
        });

        test('burde velge nyeste (nederste) periode når alle er vurdert', () => {
            const perioder = [
                lagPeriode({ id: 'mars', vurdering: 'FORSETT' }),
                lagPeriode({ id: 'april', vurdering: 'UAKTSOMT' }),
                lagPeriode({ id: 'mai', vurdering: 'GOD_TRO' }),
            ];

            expect(finnStandardValgtPeriode(perioder)?.id).toBe('mai');
        });

        test('burde velge periode som er tilbakeført pga. nytt kravgrunnlag', () => {
            const perioder = [
                lagPeriode({ id: 'mars', vurdering: 'IKKE_VURDERT' }),
                lagPeriode({
                    id: 'april',
                    vurdering: 'FORSETT',
                    tilbakeført: 'NyttKravgrunnlag',
                }),
                lagPeriode({ id: 'mai', vurdering: 'IKKE_VURDERT' }),
            ];

            expect(finnStandardValgtPeriode(perioder)?.id).toBe('april');
        });

        test('burde velge første tilbakeførte periode når flere er tilbakeført', () => {
            const perioder = [
                lagPeriode({ id: 'mars', vurdering: 'GOD_TRO' }),
                lagPeriode({
                    id: 'april',
                    vurdering: 'FORSETT',
                    tilbakeført: 'NyttKravgrunnlag',
                }),
                lagPeriode({ id: 'mai', vurdering: 'UAKTSOMT', tilbakeført: 'NyttKravgrunnlag' }),
            ];

            expect(finnStandardValgtPeriode(perioder)?.id).toBe('april');
        });
    });
});
