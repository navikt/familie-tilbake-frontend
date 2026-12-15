import { countries } from 'countries-list';

import { norskLandnavn } from '@/utils/land';

export const landvalg = Object.keys(countries)
    .map(value => ({ value, label: norskLandnavn(value) }))
    .sort((a, b) => a.label.localeCompare(b.label, 'nb'));

const ofteValgt = new Set(['NO', 'SE']);

export const grupperteLandvalg = [
    {
        id: 'ofte',
        label: 'Ofte valgte land',
        options: landvalg.filter(land => ofteValgt.has(land.value)),
    },
    {
        id: 'andre',
        label: 'Andre land',
        options: landvalg.filter(land => !ofteValgt.has(land.value)),
    },
];
