import type { AkselColor } from '@navikt/ds-react/types/theme';
import type { FC } from 'react';
import type { DokumentInfo, Journalpost, JournalposttypeEnum } from '@/generated';

import { BodyShort, Box, HStack, Tag, VStack } from '@navikt/ds-react';

import { DokumentLenke } from '@/komponenter/dokument/DokumentLenke';
import { formatterDatoOgKlokkeslett } from '@/utils/dato';
import { Hendelser, Sporingskontekst, sporHendelse } from '@/utils/sporing';

type Props = {
    journalpost: Journalpost;
    dokument: DokumentInfo;
    dato: Date;
};

const journalposttyper: Record<JournalposttypeEnum, { tekst: string; farge: AkselColor }> = {
    I: { tekst: 'Innkommende', farge: 'info' },
    U: { tekst: 'Utgående', farge: 'meta-purple' },
    N: { tekst: 'Notat', farge: 'neutral' },
};

export const Dokumentvisning: FC<Props> = ({ journalpost, dokument, dato }: Props) => {
    const tittel = dokument.tittel ?? 'Dokument uten tittel';
    const journalposttype = journalposttyper[journalpost.journalposttype];

    return (
        <Box
            as="li"
            borderWidth="1"
            borderColor="brand-blue-subtle"
            borderRadius="12"
            padding="space-16"
        >
            <VStack gap="space-8" align="start">
                <BodyShort weight="semibold" className="wrap-break-word">
                    {tittel}
                </BodyShort>
                <HStack gap="space-8" align="center">
                    <BodyShort
                        as="time"
                        dateTime={dato.toISOString()}
                        size="small"
                        textColor="subtle"
                    >
                        {formatterDatoOgKlokkeslett(dato)}
                    </BodyShort>
                    <Tag variant="moderate" size="xsmall" data-color={journalposttype.farge}>
                        {journalposttype.tekst}
                    </Tag>
                </HStack>
                {journalpost.journalposttype !== 'N' && (
                    <DokumentLenke
                        journalpostId={journalpost.journalpostId}
                        dokumentId={dokument.dokumentInfoId}
                        beskrivelse={tittel}
                        sporingsklikk={(): void =>
                            sporHendelse(Hendelser.NAVIGERE, {
                                kontekst: Sporingskontekst.Sidebar,
                                seksjon: 'dokument',
                                komponentId: 'dokumentlisting-dokument',
                                lenketekst: 'Åpne dokument i ny fane',
                                destinasjon: 'dokument i ny fane',
                            })
                        }
                    >
                        Åpne dokument i ny fane
                    </DokumentLenke>
                )}
            </VStack>
        </Box>
    );
};
