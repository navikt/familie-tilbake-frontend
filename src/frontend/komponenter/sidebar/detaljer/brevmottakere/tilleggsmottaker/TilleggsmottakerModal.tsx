import type { FC } from 'react';
import type { z } from 'zod';
import type { Tilleggsmottaker, TilleggsmottakerWritable } from '@/generated-new';

import { zodResolver } from '@hookform/resolvers/zod';
import { Button, InlineMessage, Modal, TextField } from '@navikt/ds-react';
import { RadioCard, RadioCardGroup } from '@navikt/ds-react/PREVIEW';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useParams } from 'react-router';

import { useFagsak } from '@/context/FagsakContext';
import {
    brevmottakerEndreTilleggsmottakerMutation,
    brevmottakerLeggTilTilleggsmottakerMutation,
} from '@/generated-new/@tanstack/react-query.gen';

import { ManuelleAdressefelter } from '../adresse/ManuelleAdressefelter';
import { BrevmottakerFeil } from '../BrevmottakerFeil';
import { tilleggsmottakerSchema } from './tilleggsmottakerSchema';

export const leggTilTittel = 'Legg til verge eller fullmektig';

type Props = { lukk: () => void } & (
    | { modus: 'leggTil'; tilleggsmottaker?: never }
    | { modus: 'rediger'; tilleggsmottaker: Tilleggsmottaker }
);

export const TilleggsmottakerModal: FC<Props> = ({ modus, tilleggsmottaker, lukk }: Props) => {
    const { tilbakekrevingId, fagsystem } = useFagsak();
    const { fagsakId } = useParams();
    const queryClient = useQueryClient();
    const onSuccess = async (): Promise<void> => {
        await queryClient.invalidateQueries({ queryKey: ['fagsak', fagsystem, fagsakId] });
        lukk();
    };
    const leggTil = useMutation({
        ...brevmottakerLeggTilTilleggsmottakerMutation(),
        onSuccess,
    });
    const rediger = useMutation({
        ...brevmottakerEndreTilleggsmottakerMutation(),
        onSuccess,
    });
    const { isPending, error } = modus === 'leggTil' ? leggTil : rediger;
    const mottaker = tilleggsmottaker?.mottaker;
    const form = useForm<z.infer<typeof tilleggsmottakerSchema>>({
        resolver: zodResolver(tilleggsmottakerSchema),
        defaultValues: {
            type: tilleggsmottaker?.tilleggsmottakerType,
            navn: mottaker?.navn ?? '',
            ...(mottaker?.mottakerType === 'manuell'
                ? mottaker.mottaker
                : { adressetype: 'norsk' }),
        },
    });
    const type = useWatch({ control: form.control, name: 'type' });
    const tittel =
        modus === 'leggTil' ? leggTilTittel : `Rediger ${tilleggsmottaker.tilleggsmottakerType}`;
    const lagre = form.handleSubmit(({ type, navn, ...adresse }) => {
        const body: TilleggsmottakerWritable = {
            tilleggsmottakerType: type,
            mottaker: { mottakerType: 'manuell', navn, mottaker: adresse },
        };
        if (modus === 'leggTil')
            leggTil.mutate({
                body,
                path: { tilbakekrevingId },
            });
        if (modus === 'rediger')
            rediger.mutate({
                body,
                path: { tilbakekrevingId, brevmottakerId: tilleggsmottaker.id },
                bodySerializer: (): string =>
                    JSON.stringify({
                        id: tilleggsmottaker.id,
                        tilleggsmottaker: body.tilleggsmottakerType,
                        mottaker: body.mottaker,
                    }),
            });
    });

    return (
        <Modal
            open
            onClose={lukk}
            onBeforeClose={(): boolean => !isPending}
            header={{ heading: tittel }}
            width="medium"
            portal
        >
            <form onSubmit={lagre}>
                <Modal.Body className="flex flex-col gap-4">
                    {modus === 'leggTil' && (
                        <RadioCardGroup
                            legend="Type tilleggsmottaker"
                            hideLegend
                            size="small"
                            error={form.formState.errors.type?.message}
                            value={type ?? ''}
                            onChange={(valg: string): void => {
                                if (valg === 'verge' || valg === 'fullmektig')
                                    form.setValue('type', valg, { shouldValidate: true });
                            }}
                        >
                            <div className="grid gap-4 sm:grid-cols-2">
                                <RadioCard value="verge">Verge</RadioCard>
                                <RadioCard value="fullmektig">Fullmektig</RadioCard>
                            </div>
                        </RadioCardGroup>
                    )}
                    {mottaker && mottaker.mottakerType !== 'manuell' && (
                        <InlineMessage status="warning">
                            Hvis du lagrer, erstattes den registrerte mottakeren med en manuelt
                            registrert mottaker.
                        </InlineMessage>
                    )}
                    {type && (
                        <FormProvider {...form}>
                            <ManuelleAdressefelter
                                navnefelt={
                                    <TextField
                                        label="Navn"
                                        {...form.register('navn')}
                                        error={form.formState.errors.navn?.message}
                                    />
                                }
                            />
                        </FormProvider>
                    )}
                    {error && (
                        <BrevmottakerFeil
                            tittel={
                                error.response?.data?.tittel ??
                                'Kunne ikke lagre tilleggsmottakeren'
                            }
                            melding={error.response?.data?.melding}
                        />
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button size="small" type="submit" disabled={isPending} loading={isPending}>
                        {modus === 'leggTil' ? 'Legg til' : 'Lagre'}
                    </Button>
                    <Button
                        size="small"
                        type="button"
                        variant="secondary"
                        disabled={isPending}
                        onClick={lukk}
                    >
                        Avbryt
                    </Button>
                </Modal.Footer>
            </form>
        </Modal>
    );
};
