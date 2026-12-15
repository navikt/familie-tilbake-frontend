import type { FC, PropsWithChildren } from 'react';
import type { HovedmottakerAdresse, NorskAdresse } from '@/generated-new';

import { InlineMessage, Tag, VStack } from '@navikt/ds-react';
import { useQuery } from '@tanstack/react-query';

import { brevmottakerHentPoststederOptions } from '@/generated-new/@tanstack/react-query.gen';
import { norskLandnavn } from '@/utils/land';

const NorskAdressefelt: FC<NorskAdresse> = ({ gate, postnummer }: NorskAdresse) => {
    const { data: poststeder, isError } = useQuery(brevmottakerHentPoststederOptions());
    const poststed = poststeder?.[postnummer];
    return (
        <>
            {`${gate}, ${postnummer}${poststed ? ` ${poststed}` : ''}`}
            {!poststed && (isError || poststeder) && (
                <InlineMessage size="small" status="error">
                    {isError ? 'Kunne ikke hente poststed' : 'Ukjent poststed'}
                </InlineMessage>
            )}
        </>
    );
};

type Props = PropsWithChildren<HovedmottakerAdresse>;

export const Adressefelt: FC<Props> = (props: Props) => {
    return (
        <>
            <VStack gap="space-4" className="col-span-2">
                <dt className="flex items-center gap-1 text-ax-text-neutral-subtle">
                    Adresse{props.children}
                </dt>
                <dd className="whitespace-pre-line">
                    {props.adressetype === 'freg' && (
                        <Tag size="small" variant="moderate" data-color="info">
                            Adresse fra Folkeregisteret
                        </Tag>
                    )}
                    {props.adressetype === 'norsk' && (
                        <NorskAdressefelt gate={props.gate} postnummer={props.postnummer} />
                    )}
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
