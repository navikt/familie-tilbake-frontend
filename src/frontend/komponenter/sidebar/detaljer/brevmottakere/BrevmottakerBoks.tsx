import type { FC, ReactNode } from 'react';

import { Heading } from '@navikt/ds-react';

type Props = {
    tittel: string;
    children: ReactNode;
};

export const BrevmottakerBoks: FC<Props> = ({ tittel, children }: Props) => (
    <section
        aria-label={`${tittel}-informasjon`}
        className="flex flex-col gap-2 rounded-xl border border-ax-border-brand-blue-subtle p-4"
    >
        <Heading level="3" size="xsmall" className="text-ax-text-neutral-subtle">
            {tittel}
        </Heading>
        <dl className="grid grid-cols-[auto_1fr] gap-4 text-ax-medium">{children}</dl>
    </section>
);
