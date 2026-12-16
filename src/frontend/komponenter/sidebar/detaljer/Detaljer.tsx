import type { FC } from 'react';

import { VStack } from '@navikt/ds-react';

import { useBehandling } from '@/context/BehandlingContext';

import { Brevmottakere } from './brevmottakere/Brevmottakere';
import { Faktaboks } from './Faktaboks';
import { KravgrunnlagBortfaltBoks } from './KravgrunnlagBortfaltBoks';
import { Revurderingsboks } from './Revurderingsboks';
import { VenterPåKravgrunnlagBoks } from './VenterPåKravgrunnlagBoks';

export const Detaljer: FC = () => {
    const { behandlingsårsakstype, kanEndres, status, tilbakekrevingRevurdering, venter } =
        useBehandling();

    return (
        <VStack gap="space-16">
            {status === 'AVSLUTTET_KRAVGRUNNLAG_BORTFALT' && <KravgrunnlagBortfaltBoks />}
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
