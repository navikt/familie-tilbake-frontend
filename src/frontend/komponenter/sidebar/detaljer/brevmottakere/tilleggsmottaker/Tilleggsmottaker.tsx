import type { FC, ReactNode } from 'react';
import type { Tilleggsmottaker as TilleggsmottakerData } from '@/generated-new';

import { VStack } from '@navikt/ds-react';

import { formatterOrgNummer } from '@/utils/formatter';

import { Adressevisning } from '../adresse/Adressefelt';
import { BrevmottakerBoks } from '../BrevmottakerBoks';

type Props = {
    tilleggsmottaker: TilleggsmottakerData;
    handlinger?: ReactNode;
};

export const Tilleggsmottaker: FC<Props> = ({ tilleggsmottaker, handlinger }: Props) => {
    const { mottaker } = tilleggsmottaker;
    return (
        <BrevmottakerBoks
            handlinger={handlinger}
            tittel={tilleggsmottaker.tilleggsmottakerType === 'verge' ? 'Verge' : 'Fullmektig'}
        >
            {mottaker.navn !== null && (
                <VStack gap="space-4" className="col-span-2">
                    <dt>Navn</dt>
                    <dd>{mottaker.navn}</dd>
                </VStack>
            )}
            {mottaker.mottakerType === 'manuell' && <Adressevisning {...mottaker.mottaker} />}
            {mottaker.mottakerType === 'organisasjon' && (
                <>
                    <VStack gap="space-4" className="col-span-2">
                        <dt className="text-ax-text-neutral-subtle">Organisasjonsnavn</dt>
                        <dd>{mottaker.organisasjonsnavn}</dd>
                    </VStack>
                    <VStack gap="space-4" className="col-span-2">
                        <dt className="text-ax-text-neutral-subtle">Organisasjonsnummer</dt>
                        <dd>{formatterOrgNummer(mottaker.organisasjonsnummer)}</dd>
                    </VStack>
                </>
            )}
        </BrevmottakerBoks>
    );
};
