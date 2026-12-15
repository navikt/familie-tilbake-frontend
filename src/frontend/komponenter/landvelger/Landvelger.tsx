import type { FC } from 'react';

import { UNSAFE_Combobox } from '@navikt/ds-react';

import { landvalg } from './landvalg';

export type Land = {
    alpha2: string;
};

type Props = {
    id: string;
    valgtLandkode: Land['alpha2'];
    håndterLandValgt: (land: Land) => void;
    eksluderLandkoder?: string[];
    error?: string;
};

export const Landvelger: FC<Props> = ({
    id,
    eksluderLandkoder = [],
    valgtLandkode,
    håndterLandValgt,
    error,
}: Props) => {
    const landListe = landvalg.filter(({ value }) => !eksluderLandkoder.includes(value));
    const valgtLand = landListe.find(({ value }) => value === valgtLandkode)?.label;

    return (
        <UNSAFE_Combobox
            id={id}
            label="Land"
            aria-label="Velg land for brevmottaker"
            selectedOptions={valgtLand ? [valgtLand] : []}
            options={landListe}
            onToggleSelected={(alpha2: Land['alpha2']): void => håndterLandValgt({ alpha2 })}
            error={error}
            shouldAutocomplete
        />
    );
};
