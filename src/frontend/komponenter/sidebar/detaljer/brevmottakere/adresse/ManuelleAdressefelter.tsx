import type { FC, ReactNode } from 'react';
import type { z } from 'zod';
import type { manuellAdresseSchema } from './manuellAdresseSchema';

import { HGrid, TextField } from '@navikt/ds-react';
import { ComboboxSingle } from '@navikt/ds-react/PREVIEW';
import { useFormContext, useWatch } from 'react-hook-form';

import { grupperteLandvalg } from '@/komponenter/landvelger/landvalg';

import { usePoststeder } from './usePoststeder';

type Props = { navnefelt?: ReactNode };

export const ManuelleAdressefelter: FC<Props> = ({ navnefelt }: Props) => {
    const { register, control, setValue, getFieldState, formState } =
        useFormContext<z.infer<typeof manuellAdresseSchema>>();
    const [adressetype, postnummer, land] = useWatch({
        control,
        name: ['adressetype', 'postnummer', 'land'],
    });
    const { poststeder, feil } = usePoststeder(adressetype === 'norsk');
    return (
        <>
            <div className={navnefelt ? 'grid gap-4 sm:grid-cols-2' : undefined}>
                {navnefelt}
                <ComboboxSingle
                    label="Land"
                    options={grupperteLandvalg}
                    value={adressetype === 'norsk' ? 'NO' : land || null}
                    onChange={(valg: string | null): void => {
                        setValue('land', valg ?? '');
                        setValue('adressetype', valg === 'NO' ? 'norsk' : 'utenlandsk');
                    }}
                    error={getFieldState('land', formState).error?.message}
                />
            </div>
            {adressetype === 'norsk' ? (
                <HGrid gap="space-16" className="sm:grid-cols-4">
                    <TextField
                        className="sm:col-span-2"
                        label="Gatenavn og nummer"
                        {...register('gate')}
                        error={getFieldState('gate', formState).error?.message}
                    />
                    <TextField
                        label="Postnummer"
                        {...register('postnummer')}
                        inputMode="numeric"
                        maxLength={4}
                        error={getFieldState('postnummer', formState).error?.message}
                    />
                    <TextField
                        label="Sted"
                        readOnly
                        value={poststeder?.[postnummer] ?? ''}
                        error={feil}
                    />
                </HGrid>
            ) : (
                <TextField
                    label="Full adresse"
                    description="Skriv gatenavn, nummer, postnummer og poststed"
                    {...register('adresse')}
                    error={getFieldState('adresse', formState).error?.message}
                />
            )}
        </>
    );
};
