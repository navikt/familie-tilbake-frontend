import type { Tilleggsmottaker as TilleggsmottakerData } from '@/generated-new';

import { render, screen } from '@testing-library/react';

import { TestQueryProviderMedPoststeder } from '../testutils/TestQueryProviderMedPoststeder';
import { Tilleggsmottaker } from './Tilleggsmottaker';

const renderTilleggsmottaker = (mottaker: TilleggsmottakerData['mottaker']): void => {
    render(
        <Tilleggsmottaker
            tilleggsmottaker={{
                id: '12345678-1234-4234-8234-123456789012',
                tilleggsmottakerType: 'fullmektig',
                mottaker,
            }}
        />,
        { wrapper: TestQueryProviderMedPoststeder }
    );
};

describe('Tilleggsmottaker', () => {
    test.each(['verge', 'fullmektig'] as const)('Viser %s med navn uten adresse', type => {
        render(
            <Tilleggsmottaker
                tilleggsmottaker={{
                    id: '12345678-1234-4234-8234-123456789012',
                    tilleggsmottakerType: type,
                    mottaker: {
                        mottakerType: 'person',
                        navn: 'Kari Nordmann',
                        ident: '12345678901',
                    },
                }}
            />
        );

        expect(
            screen.getByRole('heading', {
                name: type === 'verge' ? 'Verge' : 'Fullmektig',
                level: 3,
            })
        ).toBeInTheDocument();
        expect(screen.getByText('Navn', { selector: 'dt' }).nextElementSibling).toHaveTextContent(
            'Kari Nordmann'
        );
        expect(screen.queryByText('Adresse', { selector: 'dt' })).not.toBeInTheDocument();
    });

    test('Viser manuell mottaker med norsk adresse', () => {
        renderTilleggsmottaker({
            mottakerType: 'manuell',
            navn: 'Kari Nordmann',
            mottaker: { adressetype: 'norsk', gate: 'Storgata 1', postnummer: '0123' },
        });

        expect(screen.getByText('Kari Nordmann', { selector: 'dd' })).toBeInTheDocument();
        expect(screen.getByText('Storgata 1, 0123 Oslo', { selector: 'dd' })).toBeInTheDocument();
        expect(screen.queryByText('Land', { selector: 'dt' })).not.toBeInTheDocument();
    });

    test('Viser manuell mottaker med utenlandsk adresse og land', () => {
        renderTilleggsmottaker({
            mottakerType: 'manuell',
            navn: 'Kari Nordmann',
            mottaker: {
                adressetype: 'utenlandsk',
                adresse: 'Storgatan 2\n123 45 Stockholm',
                land: 'SE',
            },
        });

        expect(screen.getByText('Storgatan 2 123 45 Stockholm')).toHaveClass('whitespace-pre-line');
        expect(screen.getByText('Sverige', { selector: 'dd' })).toBeInTheDocument();
    });

    test.each(['Kari Advokat', null])('Viser organisasjon med navn %s', navn => {
        renderTilleggsmottaker({
            mottakerType: 'organisasjon',
            navn,
            organisasjonsnavn: 'Advokatfirmaet',
            organisasjonsnummer: '123456789',
        });

        expect(
            screen.getByText('Organisasjonsnavn', { selector: 'dt' }).nextElementSibling
        ).toHaveTextContent('Advokatfirmaet');
        expect(
            screen.getByText('Organisasjonsnummer', { selector: 'dt' }).nextElementSibling
        ).toHaveTextContent('123 456 789');
        if (navn !== null) {
            expect(
                screen.getByText('Navn', { selector: 'dt' }).nextElementSibling
            ).toHaveTextContent(navn);
        } else {
            expect(screen.queryByText('Navn', { selector: 'dt' })).not.toBeInTheDocument();
        }
        expect(screen.queryByText('Adresse', { selector: 'dt' })).not.toBeInTheDocument();
    });
});
