import type { AxiosError } from 'axios';
import type { FC } from 'react';
import type { BrevmottakerEndreHovedmottakerError, HovedmottakerAdresse } from '@/generated-new';

import { zodResolver } from '@hookform/resolvers/zod';
import { PencilIcon } from '@navikt/aksel-icons';
import { Button, HGrid, InlineMessage, LocalAlert, Modal, TextField } from '@navikt/ds-react';
import { ComboboxSingle, RadioCard, RadioCardGroup } from '@navikt/ds-react/PREVIEW';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useParams } from 'react-router';
import { z } from 'zod';

import { useFagsak } from '@/context/FagsakContext';
import {
    brevmottakerEndreHovedmottakerMutation,
    brevmottakerHentPoststederOptions,
} from '@/generated-new/@tanstack/react-query.gen';
import { grupperteLandvalg } from '@/komponenter/landvelger/landvalg';
import { useVisGlobalAlert } from '@/stores/globalAlertStore';

const tittel = 'Rediger adressen til mottakeren';
const skjema = z.discriminatedUnion('adressetype', [
    z.object({ adressetype: z.literal('freg') }),
    z.object({
        adressetype: z.literal('norsk'),
        gate: z.string().trim().min(1, 'Skriv gatenavn og nummer'),
        postnummer: z.string().regex(/^\d{4}$/, 'Skriv et firesifret postnummer'),
    }),
    z.object({
        adressetype: z.literal('utenlandsk'),
        land: z.string().min(1, 'Velg land'),
        adresse: z.string().trim().min(1, 'Skriv full adresse'),
    }),
]);

type Props = { adresse: HovedmottakerAdresse };
type ModalProps = Props & { lukk: () => void };

export const RedigerAdresse: FC<Props> = ({ adresse }: Props) => {
    const [åpen, setÅpen] = useState(false);
    return (
        <>
            <Button
                size="xsmall"
                variant="tertiary"
                data-color="neutral"
                icon={<PencilIcon aria-hidden />}
                aria-label={tittel}
                onClick={(): void => setÅpen(true)}
            />
            {åpen && <Adressemodal adresse={adresse} lukk={(): void => setÅpen(false)} />}
        </>
    );
};

const Adressemodal: FC<ModalProps> = ({ adresse, lukk }: ModalProps) => {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const { tilbakekrevingId, fagsystem } = useFagsak();
    const { fagsakId } = useParams();
    const queryClient = useQueryClient();
    const visGlobalAlert = useVisGlobalAlert();
    const { register, control, getValues, setValue, getFieldState, formState, handleSubmit } =
        useForm<z.infer<typeof skjema>>({
            resolver: zodResolver(skjema),
            defaultValues: adresse,
        });
    const [adressetype, postnummer, land] = useWatch({
        control,
        name: ['adressetype', 'postnummer', 'land'],
    });
    const poststeder = useQuery({
        ...brevmottakerHentPoststederOptions(),
        enabled: adressetype === 'norsk',
    });
    const lagreMottakerAdresse = useMutation({
        ...brevmottakerEndreHovedmottakerMutation(),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['fagsak', fagsystem, fagsakId] });
            dialogRef.current?.close();
        },
        onError: (feil: AxiosError<BrevmottakerEndreHovedmottakerError>) => {
            visGlobalAlert({
                status: 'error',
                title: feil.response?.data?.tittel ?? 'Kunne ikke lagre adressen',
                message: feil.response?.data?.melding,
                traceId: feil.response?.data?.traceId,
            });
        },
    });
    const velgLand = (land: string | null): void => {
        setValue('land', land ?? '');
        setValue('adressetype', land === 'NO' ? 'norsk' : 'utenlandsk');
    };

    return (
        <Modal
            ref={dialogRef}
            open
            onClose={lukk}
            onBeforeClose={(): boolean => !lagreMottakerAdresse.isPending}
            header={{ heading: tittel }}
            width="medium"
            portal
        >
            <form
                onSubmit={handleSubmit(body =>
                    lagreMottakerAdresse.mutate({ body, path: { tilbakekrevingId } })
                )}
            >
                <Modal.Body className="flex flex-col gap-4">
                    <RadioCardGroup
                        legend="Adressekilde"
                        hideLegend
                        value={adressetype === 'freg' ? 'freg' : 'manuell'}
                        onChange={(valg: string): void =>
                            valg === 'freg'
                                ? setValue('adressetype', 'freg')
                                : velgLand(getValues('land') ?? 'NO')
                        }
                    >
                        <HGrid gap="space-16" className="sm:grid-cols-2">
                            <RadioCard value="freg">Adressen fra Folkeregisteret</RadioCard>
                            <RadioCard value="manuell">Registrer manuell adresse</RadioCard>
                        </HGrid>
                    </RadioCardGroup>
                    {adressetype !== 'freg' && (
                        <>
                            <InlineMessage size="small" status="warning">
                                Vi henter adressen fra Folkeregisteret. Hvis du legger til en
                                manuell adresse, erstattes den registrerte adressen.
                            </InlineMessage>
                            <ComboboxSingle
                                label="Land"
                                options={grupperteLandvalg}
                                value={adressetype === 'norsk' ? 'NO' : land || null}
                                onChange={velgLand}
                                error={getFieldState('land', formState).error?.message}
                            />
                            {adressetype === 'norsk' ? (
                                <div className="grid gap-4 sm:grid-cols-4">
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
                                        error={
                                            getFieldState('postnummer', formState).error?.message
                                        }
                                    />
                                    <TextField
                                        label="Sted"
                                        readOnly
                                        value={poststeder.data?.[postnummer] ?? ''}
                                        error={
                                            poststeder.isError
                                                ? 'Kunne ikke hente poststed'
                                                : undefined
                                        }
                                    />
                                </div>
                            ) : (
                                <TextField
                                    label="Full adresse"
                                    description="Skriv gatenavn, nummer, postnummer og poststed"
                                    {...register('adresse')}
                                    error={getFieldState('adresse', formState).error?.message}
                                />
                            )}
                        </>
                    )}
                    {lagreMottakerAdresse.isError && (
                        <LocalAlert size="small" status="error" role="alert">
                            <LocalAlert.Header>
                                <LocalAlert.Title as="h2">
                                    {lagreMottakerAdresse.error.response?.data?.tittel ??
                                        'Kunne ikke lagre adressen'}
                                </LocalAlert.Title>
                            </LocalAlert.Header>
                            {lagreMottakerAdresse.error.response?.data?.melding && (
                                <LocalAlert.Content>
                                    {lagreMottakerAdresse.error.response.data.melding}
                                </LocalAlert.Content>
                            )}
                        </LocalAlert>
                    )}
                </Modal.Body>
                <Modal.Footer className="gap-4">
                    <Button
                        type="submit"
                        size="small"
                        disabled={lagreMottakerAdresse.isPending}
                        loading={lagreMottakerAdresse.isPending}
                    >
                        Lagre
                    </Button>
                    <Button
                        type="button"
                        size="small"
                        variant="secondary"
                        disabled={lagreMottakerAdresse.isPending}
                        onClick={(): void => dialogRef.current?.close()}
                    >
                        Avbryt
                    </Button>
                </Modal.Footer>
            </form>
        </Modal>
    );
};
