import type { FC } from 'react';

import { VStack } from '@navikt/ds-react';

import { useFagsak } from '@/context/FagsakContext';
import { ToggleName, useToggle } from '@/context/TogglesContext';
import { zHovedmottakerAdresse, zTilleggsmottaker } from '@/generated-new/zod.gen';

import { Mottaker } from './Mottaker';
import { Tilleggsmottaker } from './Tilleggsmottaker';

export const Brevmottakere: FC = () => {
    const { brevmottakere } = useFagsak();
    const brevmottakerePåskrudd = useToggle(ToggleName.Brevmottakere);
    // Fagsaken kommer fra @/generated, der diskriminatorverdiene er feil (f.eks. `NorskAdresseDto`).
    // Backend sender verdiene fra kontraktene, så vi validerer mot generated-new.
    // TODO: Fjernes når fagsaken hentes fra generated-new.
    const hovedmottaker = zHovedmottakerAdresse.safeParse(brevmottakere?.hovedmottaker).data;
    // Backend bruker «tilleggsmottaker» som diskriminator, kontraktene bruker «tilleggsmottakerType».
    const tilleggsmottaker = brevmottakere?.tilleggsmottaker
        ? zTilleggsmottaker.parse({
              ...brevmottakere.tilleggsmottaker,
              tilleggsmottakerType: brevmottakere.tilleggsmottaker.tilleggsmottaker,
          })
        : undefined;

    return (
        <VStack gap="space-24">
            <Mottaker hovedmottaker={hovedmottaker} />
            {tilleggsmottaker && brevmottakerePåskrudd && (
                <Tilleggsmottaker tilleggsmottaker={tilleggsmottaker} />
            )}
        </VStack>
    );
};
