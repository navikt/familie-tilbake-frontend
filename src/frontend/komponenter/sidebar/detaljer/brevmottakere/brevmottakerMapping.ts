import type { BrevmottakereDto } from '@/generated';
import type {
    HovedmottakerAdresse,
    Tilleggsmottaker,
    TilleggsmottakerWritable,
} from '@/generated-new';

import { zHovedmottakerAdresse, zTilleggsmottaker } from '@/generated-new/zod.gen';

// Fagsaken (der BrevmottakereDto kommer fra) kommer fra @/generated, der diskriminatorverdiene er feil (f.eks. `NorskAdresseDto`).
// Backend sender verdiene fra kontraktene, så vi validerer mot generated-new.
// TODO: Fjernes når fagsaken hentes fra generated-new.
export const lesBrevmottakere = (
    dto: BrevmottakereDto
): {
    hovedmottaker?: HovedmottakerAdresse;
    tilleggsmottaker?: Tilleggsmottaker;
} => ({
    hovedmottaker: zHovedmottakerAdresse.safeParse(dto.hovedmottaker).data,
    tilleggsmottaker: dto.tilleggsmottaker
        ? zTilleggsmottaker.parse({
              ...dto.tilleggsmottaker,
              tilleggsmottakerType: dto.tilleggsmottaker.tilleggsmottaker,
          })
        : undefined,
});

export const serialiserTilleggsmottaker = (
    { tilleggsmottakerType, mottaker }: TilleggsmottakerWritable,
    id?: string
): string => JSON.stringify({ id, tilleggsmottaker: tilleggsmottakerType, mottaker });
