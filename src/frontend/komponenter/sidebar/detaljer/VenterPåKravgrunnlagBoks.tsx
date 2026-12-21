import type { FC } from 'react';

import { BodyLong, Heading } from '@navikt/ds-react';

import { hentVentebeskrivelse, VENTER_PÅ_KRAVGRUNNLAG_TITTEL } from '@/utils/venterPåKravgrunnlag';

export const VenterPåKravgrunnlagBoks: FC = () => {
    const beskrivelse = hentVentebeskrivelse();

    return (
        <section
            aria-label={VENTER_PÅ_KRAVGRUNNLAG_TITTEL}
            className="flex flex-col gap-4 rounded-xl border border-ax-border-brand-beige-subtle bg-ax-bg-brand-beige-moderate p-4"
        >
            <Heading level="2" size="xsmall">
                {VENTER_PÅ_KRAVGRUNNLAG_TITTEL}
            </Heading>
            <BodyLong size="small">{beskrivelse}</BodyLong>
        </section>
    );
};
