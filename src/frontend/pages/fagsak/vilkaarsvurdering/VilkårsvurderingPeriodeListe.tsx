import type { FC } from 'react';
import type { DelresultatEnum } from '@/generated-new';
import type { Vilkårsperiode } from './typer';

import { ExclamationmarkTriangleIcon } from '@navikt/aksel-icons';
import { Heading, HStack, Tag, Tooltip } from '@navikt/ds-react';

import { formatCurrencyNoKr } from '@/utils/miscUtils';
import { type PeriodeTag, vurderingstag } from '@/utils/vurderingstag';

import { erPeriodeVurdert } from './utils';

const resultat: Record<DelresultatEnum, PeriodeTag> = {
    FULL_TILBAKEKREVING: {
        label: 'Full tilbakekreving',
        'data-color': 'brand-magenta',
    },
    DELVIS_TILBAKEKREVING: {
        label: 'Delvis tilbakekreving',
        'data-color': 'meta-purple',
    },
    INGEN_TILBAKEKREVING: {
        label: 'Ingen tilbakekreving',
        'data-color': 'success',
    },
};

const periodeKortAriaLabel = (periode: Vilkårsperiode): string => {
    const vurderingLabel = vurderingstag[periode.vurdering].label;
    const resultatLabel =
        periode.vurdering !== 'FORELDET' && periode.resultat
            ? resultat[periode.resultat].label
            : undefined;
    const feilutbetaltLabel = formatCurrencyNoKr(periode.feilutbetalt);
    const rettsligGrunnlagLabel =
        periode.rettsligGrunnlag.length > 0 ? periode.rettsligGrunnlag.join(', ') : undefined;

    return `Periode ${periode.fom} til ${periode.tom}. Vurdering: ${vurderingLabel}.${
        resultatLabel ? ` Resultat: ${resultatLabel}.` : ''
    } Feilutbetalt: ${feilutbetaltLabel}.${
        rettsligGrunnlagLabel ? ` Rettslig grunnlag: ${rettsligGrunnlagLabel}.` : ''
    }`;
};

type Props = {
    perioder: Vilkårsperiode[];
    erUnder4xRettsgebyr: boolean;
    valgtPeriodeId: Vilkårsperiode['id'] | undefined;
    setValgtPeriodeId: (periodeId: Vilkårsperiode['id']) => void;
};

export const VilkårsvurderingPeriodeListe: FC<Props> = ({
    perioder,
    erUnder4xRettsgebyr,
    valgtPeriodeId,
    setValgtPeriodeId,
}: Props) => {
    return (
        <section
            className="flex-1 min-h-0 scrollbar-stable flex flex-col gap-2 px-1"
            aria-label="Vilkårsvurderingsperioder"
        >
            <HStack justify="space-between" align="center">
                <Heading size="small" level="2">
                    {perioder.length > 1 ? 'Perioder' : 'Periode'}
                </Heading>
                <span aria-live="polite">
                    {perioder.filter(({ vurdering }) => erPeriodeVurdert(vurdering)).length} av{' '}
                    {perioder.length} vurdert
                </span>
            </HStack>
            <ul className="grid grid-cols-1 ax-sm:grid-cols-2 ax-md:grid-cols-1 gap-2">
                {perioder.map(periode => (
                    <li key={periode.id} className="flex min-h-11">
                        <button
                            disabled={periode.vurdering === 'FORELDET'}
                            onClick={(): void => setValgtPeriodeId(periode.id)}
                            aria-pressed={periode.id === valgtPeriodeId}
                            aria-label={periodeKortAriaLabel(periode)}
                            className={`w-full rounded-xl p-4 gap-2 flex flex-col text-left transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 enabled:cursor-pointer disabled:cursor-default disabled:bg-ax-bg-neutral-soft ${
                                periode.id === valgtPeriodeId
                                    ? 'border border-ax-bg-accent-strong bg-ax-bg-info-soft'
                                    : 'border border-ax-border-brand-blue-subtle enabled:hover:border-ax-border-neutral'
                            }`}
                        >
                            <HStack gap="space-8">
                                <Tooltip
                                    content={`Vurdering: ${vurderingstag[periode.vurdering].label}`}
                                >
                                    <Tag
                                        variant={
                                            vurderingstag[periode.vurdering].variant ?? 'moderate'
                                        }
                                        size="small"
                                        className="w-fit"
                                        data-color={vurderingstag[periode.vurdering]['data-color']}
                                    >
                                        {vurderingstag[periode.vurdering].label}
                                    </Tag>
                                </Tooltip>
                                {!['IKKE_VURDERT', 'FORELDET'].includes(periode.vurdering) && (
                                    <Tooltip
                                        content={`Resultat: ${resultat[periode.resultat].label}`}
                                    >
                                        <Tag
                                            variant="moderate"
                                            size="small"
                                            className="w-fit"
                                            data-color={resultat[periode.resultat]['data-color']}
                                        >
                                            {resultat[periode.resultat].label}
                                        </Tag>
                                    </Tooltip>
                                )}
                            </HStack>
                            <span className="font-ax-bold text-xl">
                                {periode.fom}–{periode.tom}
                            </span>
                            <span className="text-ax-text-brand-magenta flex flex-row gap-2">
                                Feilutbetalt: {formatCurrencyNoKr(periode.feilutbetalt)}
                                {erUnder4xRettsgebyr ||
                                    (periode.vurdering === 'FORELDET' && (
                                        <Tooltip
                                            content={
                                                erUnder4xRettsgebyr
                                                    ? 'Det totale feilutbetalte beløpet er under fire ganger rettsgebyret'
                                                    : 'Beløpet gjelder ikke lenger siden perioden er foreldet'
                                            }
                                        >
                                            <ExclamationmarkTriangleIcon
                                                aria-label={
                                                    erUnder4xRettsgebyr
                                                        ? 'Advarsel: Det totale feilutbetalte beløpet er under fire ganger rettsgebyret'
                                                        : 'Advarsel: Beløpet gjelder ikke lenger siden perioden er foreldet'
                                                }
                                                className="text-ax-text-neutral-subtle"
                                            />
                                        </Tooltip>
                                    ))}
                            </span>
                            {periode.rettsligGrunnlag.length > 0 && (
                                <span>{periode.rettsligGrunnlag.join(', ')}</span>
                            )}
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
};
