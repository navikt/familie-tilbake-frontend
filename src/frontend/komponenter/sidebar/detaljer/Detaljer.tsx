import type { FC } from 'react';

import { VStack } from '@navikt/ds-react';

import { useBehandling } from '@/context/BehandlingContext';
import { useFagsak } from '@/context/FagsakContext';
import { zHovedmottakerAdresse } from '@/generated-new/zod.gen';

import { MottakerBoks } from './brevmottakere/MottakerBoks';
import { Faktaboks } from './Faktaboks';
import { Revurderingsboks } from './Revurderingsboks';
import { VenterPåKravgrunnlagBoks } from './VenterPåKravgrunnlagBoks';

export const Detaljer: FC = () => {
    const { behandlingsårsakstype, kanEndres, tilbakekrevingRevurdering, venter } = useBehandling();
    const { brevmottakere } = useFagsak();
    // Fagsaken kommer fra @/generated, der diskriminatorverdiene er feil (f.eks. `NorskAdresseDto`).
    // Backend sender verdiene fra kontraktene, så vi validerer mot generated-new.
    // TODO: Fjernes når fagsaken hentes fra generated-new.
    const hovedmottaker = zHovedmottakerAdresse.safeParse(brevmottakere?.hovedmottaker).data;

    return (
        <VStack gap="space-24">
            {venter?.grunn === 'SPERRET_VENTER_PÅ_OPPDATERING_FRA_ØKONOMI' && (
                <VenterPåKravgrunnlagBoks />
            )}
            {(tilbakekrevingRevurdering || behandlingsårsakstype) && (
                <Revurderingsboks
                    revurdering={tilbakekrevingRevurdering}
                    behandlingsårsakstype={behandlingsårsakstype}
                    kanEndres={kanEndres}
                />
            )}
            <Faktaboks />
            <MottakerBoks hovedmottaker={hovedmottaker} />
        </VStack>
    );
};
