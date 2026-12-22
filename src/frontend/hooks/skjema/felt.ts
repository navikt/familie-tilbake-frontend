// biome-ignore-all lint/correctness/useExhaustiveDependencies: useCallback/useMemo bruker bevisst et subsett av avhengighetene; løses ved migrering til react-hook-form
/*
 * useFelt er en generisk skjemahook hvor feltstate og synlighet (`erSynlig`) synkroniseres
 * mot avhengighetene via en useEffect. Å fjerne disse setState-kallene krever en større
 * refaktor av skjemaløsningen — typisk migrering til react-hook-form + zod, som allerede
 * er valgt retning i prosjektet. Inntil videre må hooken beholdes som den er for å unngå
 * å bryte alle skjemaer som bruker den.
 * Unntakene for no-effect-with-fresh-deps gjelder bare gammel modell.
 * I ny modell erstattes useFelt av react-hook-form.
 *
 * Exhaustive-deps-reglene er også skrudd av her fordi useCallback/useMemo-kallene
 * bevisst bruker et subsett av avhengighetene for å unngå at memoiseringen blir meningsløs
 * (flere indre funksjoner er ikke selv memoisert). Dette løses ved migrering til
 * react-hook-form. Se også på om useEffect-bruken her er en bug eller tiltenkt funksjonalitet.
 */

import type { ChangeEvent } from 'react';
import type {
    Avhengigheter,
    Felt,
    FeltState,
    NavBaseSkjemaProps,
    NavInputProps,
    ValiderFelt,
} from './typer';

import deepEqual from 'deep-equal';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { defaultValidator, Valideringsstatus } from './typer';
import { isChangeEvent } from './utils';

/**
 * Konfigurasjon for å opprette et felt.
 *
 * @verdi verdien til feltet med generisk Verdi type
 * @valideringsfunksjon optional valideringsfunksjon på feltet
 * @skalFeltetVises optional visningsfunksjon. Kan brukes dersom skjemaet
 * skjuler felter for bruker under gitte omstendigheter
 * @avhengigheter avhengighetene som brukes til validering og vis/skjul
 */
type FeltConfig<Verdi> = {
    avhengigheter?: Avhengigheter;
    feltId?: string;
    skalFeltetVises?: (avhengigheter: Avhengigheter) => boolean;
    valideringsfunksjon?: ValiderFelt<Verdi>;
    verdi: Verdi;
    nullstillVedAvhengighetEndring?: boolean;
};

export const useFelt = <Verdi = string>({
    avhengigheter = {},
    feltId,
    skalFeltetVises,
    valideringsfunksjon = defaultValidator,
    verdi,
    nullstillVedAvhengighetEndring = true,
}: FeltConfig<Verdi>): Felt<Verdi> => {
    const [id] = useState(() => feltId ?? crypto.randomUUID());
    const initialFeltState = {
        feilmelding: '',
        valider: valideringsfunksjon,
        valideringsstatus: Valideringsstatus.IkkeValidert,
        verdi,
    };

    const [feltState, setFeltState] = useState<FeltState<Verdi>>(initialFeltState);
    const skalAvhengigheterVises = skalFeltetVises ? skalFeltetVises(avhengigheter) : true;
    const [erSynlig, setErSynlig] = useState(skalAvhengigheterVises);

    const nullstill = (): void => {
        setFeltState(initialFeltState);
    };

    // tslint:disable-next-line:no-shadowed-variable
    const validerOgSettFelt = (verdi: Verdi = feltState.verdi): FeltState<Verdi> => {
        const validertFelt: FeltState<Verdi> = feltState.valider(
            {
                ...feltState,
                verdi,
            },
            avhengigheter
        );

        if (!deepEqual(feltState, validertFelt)) {
            setFeltState(validertFelt);
        }

        return validertFelt;
    };

    const hentAvhengighetArray = (): unknown[] => {
        return avhengigheter
            ? Object.values(avhengigheter).reduce((acc: [], avhengighet: unknown) => {
                  if (avhengighet instanceof Object && 'valideringsstatus' in avhengighet) {
                      return [...acc, (avhengighet as Felt<unknown>).verdi];
                  } else {
                      return [...acc, avhengighet];
                  }
              }, [])
            : [];
    };

    /**
     * Basert på avhengighetene til feltet håndterer vi vis/skjul
     * og nullstilling på feltet.
     */
    useEffect(() => {
        if (skalFeltetVises) {
            if (
                nullstillVedAvhengighetEndring &&
                feltState.valideringsstatus !== Valideringsstatus.IkkeValidert
            ) {
                nullstill();
            }

            setErSynlig(skalFeltetVises(avhengigheter));
        } else {
            validerOgSettFelt();
        }
    }, [...hentAvhengighetArray()]);

    const onChange = useCallback(
        (verdi: ChangeEvent | Verdi) => {
            const normalisertVerdi = isChangeEvent(verdi) ? verdi.target.value : verdi;

            validerOgSettFelt(normalisertVerdi as Verdi);
        },
        // react-doctor-disable-next-line react-doctor/no-effect-with-fresh-deps
        [validerOgSettFelt]
    );

    const hentNavInputProps = useCallback(
        (visFeilmelding: boolean): NavInputProps<Verdi> => ({
            feil: visFeilmelding ? feltState.feilmelding : undefined,
            error: visFeilmelding ? feltState.feilmelding : undefined,
            id,
            onChange,
            value: feltState.verdi,
        }),
        // react-doctor-disable-next-line react-doctor/no-effect-with-fresh-deps
        [validerOgSettFelt]
    );

    const hentNavBaseSkjemaProps = useCallback(
        (visFeilmelding: boolean): NavBaseSkjemaProps<Verdi> => ({
            feil: visFeilmelding ? feltState.feilmelding : undefined,
            error: visFeilmelding ? feltState.feilmelding : undefined,
            id,
            value: feltState.verdi,
        }),
        // react-doctor-disable-next-line react-doctor/no-effect-with-fresh-deps
        [validerOgSettFelt]
    );

    return useMemo(
        () => ({
            ...feltState,
            id,
            hentNavInputProps,
            hentNavBaseSkjemaProps,
            nullstill,
            erSynlig,
            onChange,
            validerOgSettFelt,
        }),
        // react-doctor-disable-next-line react-doctor/no-effect-with-fresh-deps
        [feltState, hentNavInputProps, validerOgSettFelt, nullstill, onChange]
    );
};
