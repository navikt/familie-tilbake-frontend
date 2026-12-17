import type { FC } from 'react';

import { BodyLong, Button, Modal } from '@navikt/ds-react';
import { useState } from 'react';

import {
    KRAVGRUNNLAG_BORTFALT_BESKRIVELSE,
    KRAVGRUNNLAG_BORTFALT_TITTEL,
} from '@/utils/kravgrunnlagBortfalt';
import { MODAL_BREDDE } from '@/utils/modalUtils';

export const KravgrunnlagBortfaltModal: FC = () => {
    const [erÅpen, setErÅpen] = useState(true);
    const lukk = (): void => setErÅpen(false);

    return (
        <Modal
            open={erÅpen}
            onClose={lukk}
            header={{ heading: KRAVGRUNNLAG_BORTFALT_TITTEL, closeButton: false }}
            portal
            className={MODAL_BREDDE}
        >
            <Modal.Body>
                <BodyLong>{KRAVGRUNNLAG_BORTFALT_BESKRIVELSE}</BodyLong>
            </Modal.Body>
            <Modal.Footer>
                <Button size="small" onClick={lukk}>
                    Lukk
                </Button>
            </Modal.Footer>
        </Modal>
    );
};
