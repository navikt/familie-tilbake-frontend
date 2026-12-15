import type { FC } from 'react';
import type { KjønnEnum } from '@/generated';
import type { HovedmottakerAdresse } from '@/generated-new';

import { CopyButton, Tag, VStack } from '@navikt/ds-react';

import { useBehandling } from '@/context/BehandlingContext';
import { useFagsak } from '@/context/FagsakContext';
import { ToggleName, useToggle } from '@/context/TogglesContext';
import { formatterDatostring, hentAlder } from '@/utils';
import { formatterOrgNummer } from '@/utils/formatter';
import { Hendelser, Sporingskontekst, sporHendelse } from '@/utils/sporing';

import { Adressefelt } from './Adressefelt';
import { BrevmottakerBoks } from './BrevmottakerBoks';
import { RedigerAdresse } from './RedigerAdresse';

const erDNummer = (personIdent: string): boolean => personIdent.charAt(0) > '3';

const formatterPersonIdent = (personIdent: string): string =>
    personIdent.replace(/(\d{6})(\d{5})/, '$1 $2');

const mapKjønn = (kjønn: KjønnEnum): string => {
    switch (kjønn) {
        case 'MANN':
            return 'Mann';
        case 'KVINNE':
            return 'Kvinne';
        case 'UKJENT':
        default:
            return 'Ukjent';
    }
};

type Props = {
    hovedmottaker?: HovedmottakerAdresse;
};

export const Mottaker: FC<Props> = ({ hovedmottaker }: Props) => {
    const { bruker, institusjon } = useFagsak();
    const { kanEndres } = useBehandling();
    const brevmottakerePåskrudd = useToggle(ToggleName.Brevmottakere);
    return (
        <BrevmottakerBoks tittel="Mottaker">
            <VStack gap="space-4" className="col-span-2">
                <dt>Navn</dt>
                <dd>{bruker.navn}</dd>
            </VStack>
            {hovedmottaker && brevmottakerePåskrudd && (
                <Adressefelt {...hovedmottaker}>
                    {kanEndres && <RedigerAdresse adresse={hovedmottaker} />}
                </Adressefelt>
            )}
            {bruker.fødselsdato && (
                <VStack gap="space-4" className="col-start-1">
                    <dt className="text-ax-text-neutral-subtle">Alder</dt>
                    <dd>{hentAlder(bruker.fødselsdato, bruker.dødsdato)} år</dd>
                </VStack>
            )}
            {bruker.dødsdato && (
                <VStack gap="space-4" className="col-start-2">
                    <dt className="text-ax-text-neutral-subtle">Dødsdato</dt>
                    <dd>
                        <Tag size="small" variant="strong">
                            {formatterDatostring(bruker.dødsdato)}
                        </Tag>
                    </dd>
                </VStack>
            )}

            <VStack gap="space-4" className="col-start-1">
                <dt className=" text-ax-text-neutral-subtle">
                    {erDNummer(bruker.personIdent) ? 'D-nummer' : 'Fødselsnummer'}
                </dt>
                <dd className="flex items-center gap-1">
                    <span aria-hidden>{formatterPersonIdent(bruker.personIdent)}</span>
                    <span className="sr-only">{bruker.personIdent.split('').join(' ')}</span>
                    <CopyButton
                        copyText={bruker.personIdent}
                        className="p-0"
                        title="Kopier fødselsnummer"
                        onClick={(): void =>
                            sporHendelse(Hendelser.TEKST_KOPIERT, {
                                tekst: erDNummer(bruker.personIdent) ? 'D-nummer' : 'Fødselsnummer',
                                kontekst: Sporingskontekst.Sidebar,
                                komponentId: 'brukerinformasjon',
                            })
                        }
                    />
                </dd>
            </VStack>

            <VStack gap="space-4" className="col-start-2">
                <dt className="text-ax-text-neutral-subtle">Kjønn</dt>
                <dd>{mapKjønn(bruker.kjønn)}</dd>
            </VStack>

            {institusjon && (
                <>
                    <VStack gap="space-4" className="col-span-2">
                        <dt className="text-ax-text-neutral-subtle">Institusjon</dt>
                        <dd>{institusjon.navn}</dd>
                    </VStack>

                    <VStack gap="space-4" className="col-span-2">
                        <dt className="text-ax-text-neutral-subtle">Organisasjonsnummer</dt>
                        <dd className="flex items-center gap-1">
                            <span aria-hidden>
                                {formatterOrgNummer(institusjon.organisasjonsnummer)}
                            </span>
                            <span className="sr-only">
                                {institusjon.organisasjonsnummer.split('').join(' ')}
                            </span>
                            <CopyButton
                                copyText={institusjon.organisasjonsnummer}
                                className="p-0"
                                title="Kopier organisasjonsnummer"
                                onClick={(): void =>
                                    sporHendelse(Hendelser.TEKST_KOPIERT, {
                                        tekst: 'Organisasjonsnummer',
                                        kontekst: Sporingskontekst.Sidebar,
                                        komponentId: 'brukerinformasjon',
                                    })
                                }
                            />
                        </dd>
                    </VStack>
                </>
            )}
        </BrevmottakerBoks>
    );
};
