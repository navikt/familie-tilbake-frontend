import type { FC } from 'react';

import { LocalAlert } from '@navikt/ds-react';

type Props = { tittel: string; melding?: string };

export const BrevmottakerFeil: FC<Props> = ({ tittel, melding }: Props) => (
    <LocalAlert size="small" status="error" role="alert">
        <LocalAlert.Header>
            <LocalAlert.Title as="h2">{tittel}</LocalAlert.Title>
        </LocalAlert.Header>
        {melding && <LocalAlert.Content>{melding}</LocalAlert.Content>}
    </LocalAlert>
);
