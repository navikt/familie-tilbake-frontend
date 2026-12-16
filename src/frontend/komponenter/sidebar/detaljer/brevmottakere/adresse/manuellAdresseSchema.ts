import { z } from 'zod';

export const manuellAdresseSchema = z.discriminatedUnion('adressetype', [
    z.object({
        adressetype: z.literal('norsk'),
        gate: z.string().trim().min(1, 'Skriv gatenavn og nummer'),
        postnummer: z.string().regex(/^\d{4}$/, 'Skriv et firesifret postnummer'),
    }),
    z.object({
        adressetype: z.literal('utenlandsk'),
        land: z.string().min(1, 'Velg land'),
        adresse: z.string().trim().min(1, 'Skriv full adresse'),
    }),
]);
