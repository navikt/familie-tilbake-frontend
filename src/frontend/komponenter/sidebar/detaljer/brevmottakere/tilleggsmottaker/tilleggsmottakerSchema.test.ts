import { tilleggsmottakerSchema } from './tilleggsmottakerSchema';

describe('tilleggsmottakerSchema', () => {
    const norskVerge = {
        type: 'verge',
        navn: 'Kari Nordmann',
        adressetype: 'norsk',
        gate: 'Storgata 1',
        postnummer: '0123',
    };
    const svenskFullmektig = {
        type: 'fullmektig',
        navn: 'Kari Nordmann',
        adressetype: 'utenlandsk',
        land: 'SE',
        adresse: 'Storgatan 2, Stockholm',
    };

    test.each([norskVerge, svenskFullmektig])(
        'beholder bare aktive adressefelt for $type',
        skjema => {
            expect(
                tilleggsmottakerSchema.parse({ ...norskVerge, ...svenskFullmektig, ...skjema })
            ).toEqual(skjema);
        }
    );

    test.each([
        [{ ...norskVerge, type: undefined }, 'type', 'Velg mottakertype'],
        [{ ...norskVerge, navn: ' ' }, 'navn', 'Skriv navn'],
        [{ ...norskVerge, gate: ' ' }, 'gate', 'Skriv gatenavn og nummer'],
        [{ ...norskVerge, postnummer: '12ab' }, 'postnummer', 'Skriv et firesifret postnummer'],
        [{ ...svenskFullmektig, land: '' }, 'land', 'Velg land'],
        [{ ...svenskFullmektig, adresse: ' ' }, 'adresse', 'Skriv full adresse'],
    ] as const)('viser feltfeil for %j', (skjema, felt, melding) => {
        const resultat = tilleggsmottakerSchema.safeParse(skjema);
        expect(resultat.error?.issues).toContainEqual(
            expect.objectContaining({ path: [felt], message: melding })
        );
    });
});
