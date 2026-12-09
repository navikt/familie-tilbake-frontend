import type { FC } from 'react';
import type { HovedmottakerAdresse } from '@/generated-new';

import { Tag, VStack } from '@navikt/ds-react';

import { norskLandnavn } from '@/utils/land';

type Props = HovedmottakerAdresse;

export const Adressefelt: FC<Props> = (props: Props) => {
    return (
        <>
            <VStack gap="space-4" className="col-span-2">
                <dt className="text-ax-text-neutral-subtle">Adresse</dt>
                <dd className="whitespace-pre-line">
                    {props.adressetype === 'freg' && (
                        <Tag size="small" variant="moderate" data-color="info">
                            Adresse fra Folkeregisteret
                        </Tag>
                    )}
                    {props.adressetype === 'norsk' && `${props.gate}, ${props.postnummer}`}
                    {props.adressetype === 'utenlandsk' && props.adresse}
                </dd>
            </VStack>
            {props.adressetype === 'utenlandsk' && (
                <VStack gap="space-4" className="col-span-2">
                    <dt className="text-ax-text-neutral-subtle">Land</dt>
                    <dd>{norskLandnavn(props.land)}</dd>
                </VStack>
            )}
        </>
    );
};
