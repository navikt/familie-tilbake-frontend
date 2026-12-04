import type { LocalAlertProps } from '@navikt/ds-react';
import type { FC } from 'react';

import { LocalAlert } from '@navikt/ds-react';

import { TraceId } from '@/komponenter/feil/TraceId';

type Props = LocalAlertProps & {
    width?: number;
    venstrePosisjon?: number;
    title: string;
    traceId?: string;
    stackIndex?: number;
    onClose?: () => void;
};

const alertHeight = 90;
const alertGap = 8;
const baseBottom = 112;
const distanceToParent = 20;

export const FixedAlert: FC<Props> = ({
    width,
    venstrePosisjon = 0,
    children,
    title,
    traceId,
    status,
    stackIndex = 0,
    onClose,
    ...props
}: Props) => {
    const bottomPosition = baseBottom + stackIndex * (alertHeight + alertGap);
    const alertWidth = width && width > distanceToParent ? width - distanceToParent : undefined;
    const venstreOffset = venstrePosisjon + distanceToParent / 2;

    return (
        <LocalAlert
            className="fixed z-50"
            style={{
                width: alertWidth,
                left: `${venstreOffset}px`,
                bottom: `${bottomPosition}px`,
            }}
            status={status}
            {...props}
        >
            <LocalAlert.Header>
                <LocalAlert.Title>{title}</LocalAlert.Title>
                <LocalAlert.CloseButton onClick={onClose} />
            </LocalAlert.Header>
            {(children || traceId) && (
                <LocalAlert.Content className="flex flex-col gap-2">
                    {children}
                    <TraceId traceId={traceId} />
                </LocalAlert.Content>
            )}
        </LocalAlert>
    );
};
