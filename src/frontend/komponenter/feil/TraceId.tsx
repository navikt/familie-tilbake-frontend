import type { FC } from 'react';

import { BodyShort, CopyButton, HStack, VStack } from '@navikt/ds-react';

type Props = {
    traceId?: string;
};

export const TraceId: FC<Props> = ({ traceId }: Props) => {
    if (!traceId?.trim()) return null;

    return (
        <VStack gap="space-4">
            <BodyShort size="small">Oppgi denne ID-en når du melder feil i porten.</BodyShort>
            <HStack gap="space-8" align="center">
                <BodyShort size="small" className="break-all">
                    ID: {traceId}
                </BodyShort>
                <CopyButton
                    copyText={traceId}
                    size="small"
                    text="Kopier ID-en"
                    activeText="Kopiert"
                />
            </HStack>
        </VStack>
    );
};
