import type { TagProps } from '@navikt/ds-react';
import type { BeregningsresultatVurdering } from '@/generated-new';
import type { Vurderingsstatus } from '@/pages/fagsak/vilkaarsvurdering/typer';

export type PeriodeTag = {
    label: string;
    'data-color': TagProps['data-color'];
    variant?: TagProps['variant'];
};

export const vurderingsmapper: Record<BeregningsresultatVurdering, Vurderingsstatus> = {
    Forsett: 'FORSETT',
    GrovUaktsomhet: 'GROVT_UAKTSOMHET',
    Uaktsomhet: 'UAKTSOMT',
    GodTro: 'GOD_TRO',
    Forstod: 'FORSTO',
    BurdeForstått: 'BURDE_FORSTÅTT',
    Foreldet: 'FORELDET',
};

export const vurderingstag: Record<Vurderingsstatus, PeriodeTag> = {
    IKKE_VURDERT: {
        label: 'Ikke vurdert',
        'data-color': 'neutral',
    },
    FORELDET: {
        label: 'Foreldet',
        'data-color': 'neutral',
        variant: 'strong',
    },
    GOD_TRO: { label: 'God tro', 'data-color': 'success' },
    FORSETT: {
        label: 'Forsett',
        'data-color': 'brand-magenta',
    },
    GROVT_UAKTSOMHET: {
        label: 'Grovt uaktsomt',
        'data-color': 'warning',
    },
    UAKTSOMT: {
        label: 'Uaktsomt',
        'data-color': 'meta-purple',
    },
    FORSTO: { label: 'Forsto', 'data-color': 'meta-lime' },
    BURDE_FORSTÅTT: {
        label: 'Burde forstått',
        'data-color': 'brand-beige',
    },
};
