import type { FC } from 'react';

import { BodyLong, Button, Modal } from '@navikt/ds-react';
import { useState } from 'react';

import { MODAL_BREDDE } from '@/utils/modalUtils';

export const KravgrunnlagBortfaltModal: FC = () => {
    const [erÅpen, setErÅpen] = useState(true);
    const lukk = (): void => setErÅpen(false);

    return (
        <Modal
            open={erÅpen}
            onClose={lukk}
            header={{ heading: 'Saken er avsluttet', closeButton: false }}
            portal
            className={MODAL_BREDDE}
        >
            <Modal.Body>
                <BodyLong>
                    Kravgrunnlaget er bortfalt. Det foreligger ikke lenger en feilutbetaling som kan
                    kreves tilbake, og saken er derfor avsluttet.
                </BodyLong>
            </Modal.Body>
            <Modal.Footer>
                <Button size="small" onClick={lukk}>
                    Lukk
                </Button>
            </Modal.Footer>
        </Modal>
    );
};
