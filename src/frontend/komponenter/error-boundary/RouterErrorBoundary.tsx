import type { FC } from 'react';
import type { ClientOnErrorFunction } from 'react-router';

import { markErrorCaptured } from '@nais/apm';
import { isRouteErrorResponse, useRouteError } from 'react-router';

import { InternServerFeil } from '@/pages/feilsider/InternServerFeil';
import { hentTraceId } from '@/utils/httpUtils';

import { rapporterRenderFeil } from './rapporterRenderFeil';

export const rapporterRouterfeil = (
    feil: unknown,
    { errorInfo }: Parameters<ClientOnErrorFunction>[1]
): void => {
    const rapportertFeil =
        feil instanceof Error
            ? feil
            : new Error(
                  isRouteErrorResponse(feil)
                      ? `Routerfeil med status ${feil.status}`
                      : 'Ukjent routerfeil'
              );

    rapporterRenderFeil(rapportertFeil, errorInfo ?? {});
};

export const RouterErrorBoundary: FC = () => {
    const feil = useRouteError();
    markErrorCaptured(feil);

    return <InternServerFeil traceId={hentTraceId(feil)} />;
};
