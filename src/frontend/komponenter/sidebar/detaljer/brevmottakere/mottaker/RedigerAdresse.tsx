import type { AxiosError } from 'axios';
import type { FC } from 'react';
import type { BrevmottakerEndreHovedmottakerError, HovedmottakerAdresse } from '@/generated-new';

import { zodResolver } from '@hookform/resolvers/zod';
import { PencilIcon } from '@navikt/aksel-icons';
import { Button, HGrid, InlineMessage, Modal } from '@navikt/ds-react';
import { RadioCard, RadioCardGroup } from '@navikt/ds-react/PREVIEW';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useParams } from 'react-router';
import { z } from 'zod';

import { useFagsak } from '@/context/FagsakContext';
import { brevmottakerEndreHovedmottakerMutation } from '@/generated-new/@tanstack/react-query.gen';
import { useVisGlobalAlert } from '@/stores/globalAlertStore';

import { ManuelleAdressefelter } from '../adresse/ManuelleAdressefelter';
import { manuellAdresseSchema } from '../adresse/manuellAdresseSchema';
import { BrevmottakerFeil } from '../BrevmottakerFeil';

const tittel = 'Rediger adressen til mottakeren';
const skjema = z.discriminatedUnion('adressetype', [
    z.object({ adressetype: z.literal('freg') }),
    ...manuellAdresseSchema.options,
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
    const form = useForm<z.infer<typeof skjema>>({
        resolver: zodResolver(skjema),
        defaultValues: adresse,
    });
    const { control, getValues, setValue, handleSubmit } = form;
    const adressetype = useWatch({ control, name: 'adressetype' });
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
                            <FormProvider {...form}>
                                <ManuelleAdressefelter />
                            </FormProvider>
                        </>
                    )}
                    {lagreMottakerAdresse.isError && (
                        <BrevmottakerFeil
                            tittel={
                                lagreMottakerAdresse.error.response?.data?.tittel ??
                                'Kunne ikke lagre adressen'
                            }
                            melding={lagreMottakerAdresse.error.response?.data?.melding}
                        />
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
