import type { PropsWithChildren, ReactElement } from 'react';

import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';

import { brevmottakerHentPoststederQueryKey } from '@/generated-new/@tanstack/react-query.gen';
import { createTestQueryClient } from '@/testutils/queryTestUtils';

export const TestQueryProviderMedPoststeder = ({ children }: PropsWithChildren): ReactElement => {
    const [klient] = useState(() => {
        const klient = createTestQueryClient();
        const nøkkel = brevmottakerHentPoststederQueryKey();
        klient.setQueryDefaults(nøkkel, { gcTime: Infinity, staleTime: Infinity });
        klient.setQueryData(nøkkel, { '0123': 'Oslo' });
        return klient;
    });
    return <QueryClientProvider client={klient}>{children}</QueryClientProvider>;
};
