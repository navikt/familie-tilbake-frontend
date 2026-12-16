import type { FC } from 'react';
import type { Tilleggsmottaker } from '@/generated-new';

import { Button, Modal } from '@navikt/ds-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router';

import { useFagsak } from '@/context/FagsakContext';
import { brevmottakerSlettBrevmottakerMutation } from '@/generated-new/@tanstack/react-query.gen';

import { BrevmottakerFeil } from '../BrevmottakerFeil';

type Props = { tilleggsmottaker: Tilleggsmottaker; lukk: () => void };

export const FjernTilleggsmottakerModal: FC<Props> = ({ tilleggsmottaker, lukk }: Props) => {
    const { tilbakekrevingId, fagsystem } = useFagsak();
    const { fagsakId } = useParams();
    const queryClient = useQueryClient();
    const { mutate, error, isPending } = useMutation({
        ...brevmottakerSlettBrevmottakerMutation(),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['fagsak', fagsystem, fagsakId] });
            lukk();
        },
    });
    const type = tilleggsmottaker.tilleggsmottakerType;
    return (
        <Modal
            open
            onClose={lukk}
            onBeforeClose={(): boolean => !isPending}
            header={{ heading: `Fjern ${type}` }}
            width="medium"
            portal
        >
            <Modal.Body className="flex flex-col gap-4">
                <p>
                    Er du sikker på at du vil fjerne{' '}
                    {type === 'verge' ? 'vergen?' : 'den fullmektige?'}
                </p>
                {error && (
                    <BrevmottakerFeil
                        tittel={
                            error.response?.data?.tittel ?? 'Kunne ikke fjerne tilleggsmottakeren'
                        }
                        melding={error.response?.data?.melding}
                    />
                )}
            </Modal.Body>
            <Modal.Footer>
                <Button
                    size="small"
                    disabled={isPending}
                    loading={isPending}
                    onClick={(): void =>
                        mutate({ path: { tilbakekrevingId, brevmottakerId: tilleggsmottaker.id } })
                    }
                >
                    Fjern
                </Button>
                <Button size="small" variant="secondary" disabled={isPending} onClick={lukk}>
                    Avbryt
                </Button>
            </Modal.Footer>
        </Modal>
    );
};
