import type { FC } from 'react';
import type { DokumentInfo } from '@/generated-new';

import { BodyShort, InlineMessage, Skeleton, VStack } from '@navikt/ds-react';

import { SendtBrevinfo } from '@/komponenter/dokument/SendtBrevinfo';
import { TraceId } from '@/komponenter/feil/TraceId';
import { Hendelser, Sporingskontekst, sporHendelse } from '@/utils/sporing';

type Props = {
    dokumentInfo: DokumentInfo | undefined;
    feilmelding: string | undefined;
    traceId?: string;
};

export const SendtVedtaksbrev: FC<Props> = ({ dokumentInfo, feilmelding, traceId }: Props) => (
    <section aria-label="Sendt vedtaksbrev" className="max-w-md">
        {feilmelding ? (
            <VStack gap="space-8">
                <InlineMessage size="small" status="error">
                    <VStack gap="space-8">
                        <BodyShort size="small" weight="semibold">
                            Kunne ikke hente det sendte vedtaksbrevet
                        </BodyShort>
                        <BodyShort size="small">{feilmelding}</BodyShort>
                    </VStack>
                </InlineMessage>
                <TraceId traceId={traceId} />
            </VStack>
        ) : dokumentInfo ? (
            <SendtBrevinfo
                sendtTid={dokumentInfo.brevSendt}
                journalpostId={dokumentInfo.journalpostId}
                dokumentId={dokumentInfo.dokumentId}
                beskrivelse="vedtaksbrev"
                sporingsklikk={(): void =>
                    sporHendelse(Hendelser.KNAPP_KLIKKET, {
                        kontekst: Sporingskontekst.Vedtak,
                        komponentId: 'vis-sendt-vedtaksbrev',
                        tekst: 'Se brevet',
                    })
                }
            />
        ) : (
            <Skeleton variant="rounded" height="3.5rem" />
        )}
    </section>
);
