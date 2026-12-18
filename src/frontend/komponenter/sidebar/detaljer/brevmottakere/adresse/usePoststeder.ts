import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';

import { brevmottakerHentPoststederOptions } from '@/generated-new/@tanstack/react-query.gen';

const backendfeil = z.object({ tittel: z.string().optional(), melding: z.string().optional() });

export const usePoststeder = (
    aktiv = true
): {
    poststeder?: Record<string, string>;
    feil?: string;
} => {
    const { data: poststeder, error } = useQuery({
        ...brevmottakerHentPoststederOptions(),
        enabled: aktiv,
    });
    if (!error) return { poststeder };
    const detaljer = backendfeil.safeParse(error.response?.data).data;
    return {
        poststeder,
        feil: [detaljer?.tittel ?? 'Kunne ikke hente poststed', detaljer?.melding]
            .filter(Boolean)
            .join(': '),
    };
};
