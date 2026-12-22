import type { FC } from 'react';

import { useBehandling } from '@/context/BehandlingContext';
import { useFagsak } from '@/context/FagsakContext';
import { MottakerType } from '@/typer/Brevmottaker';
import { formaterIdent, lagPersonLabel } from '@/utils/formatter';

export const BrevmottakerListe: FC = () => {
    const { institusjon, bruker } = useFagsak();
    const { manuelleBrevmottakere } = useBehandling();
    const skalViseInstitusjon = !!institusjon;
    const mottakereMedUtenlandskAdresse = manuelleBrevmottakere.filter(
        ({ brevmottaker }) => brevmottaker.type === MottakerType.BrukerMedUtenlandskAdresse
    );
    const dødsbomottakere = manuelleBrevmottakere.filter(
        ({ brevmottaker }) => brevmottaker.type === MottakerType.Dødsbo
    );
    const fullmektiger = manuelleBrevmottakere.filter(
        ({ brevmottaker }) => brevmottaker.type === MottakerType.Fullmektig
    );
    const verger = manuelleBrevmottakere.filter(
        ({ brevmottaker }) => brevmottaker.type === MottakerType.Verge
    );

    const skalViseSøker =
        bruker &&
        !institusjon &&
        dødsbomottakere.length === 0 &&
        mottakereMedUtenlandskAdresse.length === 0;

    return (
        <ul>
            {skalViseSøker && (
                <li key="søker">{lagPersonLabel(bruker.personIdent || '', bruker)}</li>
            )}
            {skalViseInstitusjon && (
                <li key="institusjon">{`Institusjon | ${
                    institusjon.navn?.concat(' |') || ''
                } ${formaterIdent(institusjon.organisasjonsnummer)}`}</li>
            )}
            {mottakereMedUtenlandskAdresse.map(({ id, brevmottaker }) => (
                <li key={id}>{brevmottaker.navn} | Utenlandsk adresse</li>
            ))}
            {dødsbomottakere.map(({ id, brevmottaker }) => (
                <li key={id}>{brevmottaker.navn} | Dødsbo</li>
            ))}
            {fullmektiger.map(({ id, brevmottaker }) => (
                <li key={id}>{brevmottaker.navn} | Fullmektig</li>
            ))}
            {verger.map(({ id, brevmottaker }) => (
                <li key={id}>{brevmottaker.navn} | Verge</li>
            ))}
        </ul>
    );
};
