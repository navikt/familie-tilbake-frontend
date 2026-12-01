import type { FC } from 'react';

import { ExternalLinkIcon, PaperplaneIcon } from '@navikt/aksel-icons';
import { BodyShort, Box, Button, HStack, VStack } from '@navikt/ds-react';

import { formatterDatostring } from '@/utils';

import { useÅpneDokument } from './useÅpneDokument';

type Props = {
    sendtTid: string;
    journalpostId: string;
    dokumentId: string;
    beskrivelse: string;
    sporingsklikk: () => void;
};

export const SendtBrevinfo: FC<Props> = ({
    sendtTid,
    journalpostId,
    dokumentId,
    beskrivelse,
    sporingsklikk,
}: Props) => {
    const { henter, åpneDokument } = useÅpneDokument(journalpostId, dokumentId);

    return (
        <Box
            background="default"
            borderColor="neutral-subtle"
            borderWidth="1"
            borderRadius="12"
            paddingInline="space-12"
            paddingBlock="space-8"
        >
            <HStack align="center" gap="space-8" wrap={false}>
                <HStack align="center" gap="space-16" wrap={false} className="min-w-0 grow">
                    <PaperplaneIcon
                        fontSize="2.25rem"
                        aria-hidden
                        className="shrink-0 text-ax-text-neutral-subtle"
                    />
                    <VStack className="min-w-0">
                        <BodyShort
                            size="small"
                            weight="semibold"
                            className="text-ax-text-neutral-subtle"
                        >
                            Brevet ble sendt
                        </BodyShort>
                        <BodyShort
                            as="time"
                            dateTime={sendtTid}
                            size="medium"
                            weight="semibold"
                            className="text-ax-text-neutral"
                        >
                            {formatterDatostring(sendtTid)}
                        </BodyShort>
                    </VStack>
                </HStack>
                <Button
                    type="button"
                    size="small"
                    data-color="neutral"
                    variant="secondary"
                    className="shrink-0"
                    loading={henter}
                    icon={<ExternalLinkIcon aria-hidden />}
                    iconPosition="right"
                    onClick={(): void => {
                        sporingsklikk();
                        åpneDokument();
                    }}
                >
                    Se brevet
                    <span className="sr-only">: {beskrivelse} (åpnes i ny fane)</span>
                </Button>
            </HStack>
        </Box>
    );
};
