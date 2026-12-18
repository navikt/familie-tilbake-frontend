import type { FC } from 'react';

import { VStack } from '@navikt/ds-react';

import { useBehandling } from '@/context/BehandlingContext';
import { useFagsak } from '@/context/FagsakContext';
import { ToggleName, useToggle } from '@/context/TogglesContext';

import { lesBrevmottakere } from './brevmottakerMapping';
import { Mottaker } from './mottaker/Mottaker';
import { TilleggsmottakerSeksjon } from './tilleggsmottaker/TilleggsmottakerSeksjon';

export const Brevmottakere: FC = () => {
    const { brevmottakere } = useFagsak();
    const { kanEndres } = useBehandling();
    const påskrudd = useToggle(ToggleName.Brevmottakere);
    const mottakere = påskrudd && brevmottakere ? lesBrevmottakere(brevmottakere) : undefined;

    return (
        <VStack gap="space-16">
            <Mottaker mottaker={mottakere?.hovedmottaker} kanEndres={kanEndres} />
            {mottakere && (
                <TilleggsmottakerSeksjon
                    tilleggsmottaker={mottakere.tilleggsmottaker}
                    kanEndres={kanEndres}
                />
            )}
        </VStack>
    );
};
