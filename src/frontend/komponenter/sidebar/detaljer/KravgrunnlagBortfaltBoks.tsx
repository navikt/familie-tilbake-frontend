import type { FC } from 'react';

import { BodyLong, Heading } from '@navikt/ds-react';

import {
    KRAVGRUNNLAG_BORTFALT_BESKRIVELSE,
    KRAVGRUNNLAG_BORTFALT_TITTEL,
} from '@/utils/kravgrunnlagBortfalt';

export const KravgrunnlagBortfaltBoks: FC = () => (
    <section
        aria-label={KRAVGRUNNLAG_BORTFALT_TITTEL}
        className="flex flex-col gap-2 rounded-xl border border-ax-border-danger-subtle bg-ax-bg-danger-moderate p-4"
    >
        <Heading level="2" size="small">
            {KRAVGRUNNLAG_BORTFALT_TITTEL}
        </Heading>
        <BodyLong size="small">{KRAVGRUNNLAG_BORTFALT_BESKRIVELSE}</BodyLong>
    </section>
);
