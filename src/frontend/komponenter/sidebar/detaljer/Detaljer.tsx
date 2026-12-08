import type { FC } from 'react';

import { VStack } from '@navikt/ds-react';

import { useBehandling } from '@/context/BehandlingContext';

import { Brevmottakere } from './brevmottakere/Brevmottakere';
import { Faktaboks } from './Faktaboks';
import { Revurderingsboks } from './Revurderingsboks';
import { VenterPåKravgrunnlagBoks } from './VenterPåKravgrunnlagBoks';

export const Detaljer: FC = () => {
    const { behandlingsårsakstype, kanEndres, tilbakekrevingRevurdering, venter } = useBehandling();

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
            <Brevmottakere />
        </VStack>
    );
};
