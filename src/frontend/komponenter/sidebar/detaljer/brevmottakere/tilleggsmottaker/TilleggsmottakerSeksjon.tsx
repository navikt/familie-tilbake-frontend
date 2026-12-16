import type { FC } from 'react';
import type { Tilleggsmottaker as TilleggsmottakerType } from '@/generated-new';

import { PencilIcon, PlusIcon, XMarkIcon } from '@navikt/aksel-icons';
import { Button, HStack, InlineMessage } from '@navikt/ds-react';
import { useState } from 'react';

import { FjernTilleggsmottakerModal } from './FjernTilleggsmottakerModal';
import { Tilleggsmottaker } from './Tilleggsmottaker';
import { leggTilTittel, TilleggsmottakerModal } from './TilleggsmottakerModal';

type Props = { tilleggsmottaker?: TilleggsmottakerType; kanEndres: boolean };
const rullTilMelding = (melding: HTMLElement | null): void => {
    melding?.scrollIntoView({
        block: 'nearest',
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ? 'instant'
            : 'smooth',
    });
};

export const TilleggsmottakerSeksjon: FC<Props> = ({ tilleggsmottaker, kanEndres }: Props) => {
    const [handling, setHandling] = useState<'leggTil' | 'rediger' | 'fjern' | null>(null);
    const lukk = (): void => setHandling(null);

    return (
        <>
            {tilleggsmottaker && (
                <Tilleggsmottaker
                    tilleggsmottaker={tilleggsmottaker}
                    handlinger={
                        kanEndres && (
                            <HStack gap="space-4">
                                <Button
                                    size="xsmall"
                                    variant="tertiary"
                                    data-color="neutral"
                                    aria-label={`Rediger ${tilleggsmottaker.tilleggsmottakerType}`}
                                    icon={<PencilIcon aria-hidden />}
                                    onClick={(): void => setHandling('rediger')}
                                />
                                <Button
                                    size="xsmall"
                                    variant="tertiary"
                                    data-color="neutral"
                                    aria-label={`Fjern ${tilleggsmottaker.tilleggsmottakerType}`}
                                    icon={<XMarkIcon aria-hidden />}
                                    onClick={(): void => setHandling('fjern')}
                                />
                            </HStack>
                        )
                    }
                />
            )}
            {kanEndres && (
                <>
                    <Button
                        className="self-start"
                        size="xsmall"
                        variant="tertiary"
                        data-color="neutral"
                        icon={<PlusIcon aria-hidden />}
                        onClick={(): void => setHandling('leggTil')}
                    >
                        {leggTilTittel}
                    </Button>
                    {handling === 'leggTil' &&
                        (tilleggsmottaker ? (
                            <InlineMessage
                                ref={rullTilMelding}
                                role="status"
                                status="info"
                                size="small"
                            >
                                Du må fjerne{' '}
                                {tilleggsmottaker.tilleggsmottakerType === 'verge'
                                    ? 'vergen'
                                    : 'den fullmektige'}{' '}
                                før du kan legge til en ny.
                            </InlineMessage>
                        ) : (
                            <TilleggsmottakerModal modus="leggTil" lukk={lukk} />
                        ))}
                </>
            )}
            {kanEndres && tilleggsmottaker && handling === 'rediger' && (
                <TilleggsmottakerModal
                    modus="rediger"
                    tilleggsmottaker={tilleggsmottaker}
                    lukk={lukk}
                />
            )}
            {kanEndres && tilleggsmottaker && handling === 'fjern' && (
                <FjernTilleggsmottakerModal tilleggsmottaker={tilleggsmottaker} lukk={lukk} />
            )}
        </>
    );
};
