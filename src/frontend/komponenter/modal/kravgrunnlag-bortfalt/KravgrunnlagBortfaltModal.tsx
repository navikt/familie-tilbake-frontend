import type { FC } from 'react';

import { BodyLong, Button, Modal } from '@navikt/ds-react';
import { useRef } from 'react';

import {
    KRAVGRUNNLAG_BORTFALT_BESKRIVELSE,
    KRAVGRUNNLAG_BORTFALT_TITTEL,
} from '@/utils/kravgrunnlagBortfalt';
import { MODAL_BREDDE } from '@/utils/modalUtils';

export const KravgrunnlagBortfaltModal: FC = () => {
    const dialogRef = useRef<HTMLDialogElement>(null);

    return (
        <Modal
            ref={dialogRef}
            open
            onClose={undefined}
            header={{ heading: KRAVGRUNNLAG_BORTFALT_TITTEL, closeButton: false }}
            portal
            className={MODAL_BREDDE}
        >
            <Modal.Body>
                <BodyLong>{KRAVGRUNNLAG_BORTFALT_BESKRIVELSE}</BodyLong>
            </Modal.Body>
            <Modal.Footer>
                <Button size="small" onClick={(): void => dialogRef.current?.close()}>
                    Lukk
                </Button>
            </Modal.Footer>
        </Modal>
    );
};
