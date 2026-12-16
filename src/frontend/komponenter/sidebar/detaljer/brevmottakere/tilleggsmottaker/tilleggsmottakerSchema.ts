import { z } from 'zod';

import { manuellAdresseSchema } from '../adresse/manuellAdresseSchema';

const [norsk, utenlandsk]: typeof manuellAdresseSchema.options = manuellAdresseSchema.options;
const navn = z.string().trim().min(1, 'Skriv navn');
const verge = z.object({ type: z.literal('verge'), navn });
const fullmektig = z.object({ type: z.literal('fullmektig'), navn });

export const tilleggsmottakerSchema = z.discriminatedUnion(
    'type',
    [
        z.discriminatedUnion('adressetype', [
            norsk.extend(verge.shape),
            utenlandsk.extend(verge.shape),
        ]),
        z.discriminatedUnion('adressetype', [
            norsk.extend(fullmektig.shape),
            utenlandsk.extend(fullmektig.shape),
        ]),
    ],
    { error: 'Velg mottakertype' }
);
