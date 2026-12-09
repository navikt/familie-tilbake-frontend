import type { ComponentProps } from 'react';
import type { FrontendBrukerDto, InstitusjonDto } from '@/generated';
import type { HovedmottakerAdresse } from '@/generated-new';
import type { Adressefelt } from './Adressefelt';

import { render, screen } from '@testing-library/react';
import { expectTypeOf } from 'vitest';

import { FagsakContext } from '@/context/FagsakContext';
import { ToggleName } from '@/context/TogglesContext';
import { lagFagsak } from '@/testdata/fagsakFactory';
import { TestTogglesProvider } from '@/testdata/togglesContextFactory';

import { Mottaker } from './Mottaker';

vi.mock(import('@/utils'), async importOriginal => {
    const actual = await importOriginal();
    return {
        ...actual,
        hentAlder: vi.fn(() => 42),
    };
});

const baseBruker = (override: Partial<FrontendBrukerDto> = {}): FrontendBrukerDto => ({
    navn: 'Ola Nordmann',
    fødselsdato: '1990-05-17',
    dødsdato: undefined,
    kjønn: 'MANN',
    personIdent: '01020312345',
    ...override,
});

const baseInstitusjon = (override: Partial<InstitusjonDto> = {}): InstitusjonDto => ({
    navn: 'Solgløtt Omsorg',
    organisasjonsnummer: '123456789',
    ...override,
});

const renderBrukerInformasjon = (
    bruker: Partial<FrontendBrukerDto> | null = null,
    institusjon: Partial<InstitusjonDto> | null = null,
    hovedmottaker?: HovedmottakerAdresse,
    brevmottakerePåskrudd = true
): void => {
    render(
        <FagsakContext
            value={lagFagsak({
                bruker: bruker ? baseBruker(bruker) : baseBruker(),
                institusjon: institusjon ? baseInstitusjon(institusjon) : undefined,
            })}
        >
            <TestTogglesProvider
                påskrudde={brevmottakerePåskrudd ? [ToggleName.Brevmottakere] : []}
            >
                <Mottaker hovedmottaker={hovedmottaker} />
            </TestTogglesProvider>
        </FagsakContext>
    );
};

describe('Mottaker', () => {
    test('Viser heading', () => {
        renderBrukerInformasjon();
        expect(screen.getByRole('heading', { name: 'Mottaker' })).toBeInTheDocument();
    });

    test('Viser navn', () => {
        renderBrukerInformasjon({ navn: 'Kari Saksbehandler' });
        expect(screen.getByText('Kari Saksbehandler')).toBeInTheDocument();
    });

    test('Viser info-tag for adresse fra Folkeregisteret', () => {
        renderBrukerInformasjon(null, null, { adressetype: 'freg' });

        expect(screen.getByText('Adresse fra Folkeregisteret')).toHaveAttribute(
            'data-color',
            'info'
        );
        expect(screen.getByText('Adresse', { selector: 'dt' })).toBeInTheDocument();
        expect(screen.queryByText('Land', { selector: 'dt' })).not.toBeInTheDocument();
    });

    test('Viser norsk adresse', () => {
        renderBrukerInformasjon(null, null, {
            adressetype: 'norsk',
            gate: 'Storgata 1',
            postnummer: '0123',
        });

        expect(screen.getByText('Storgata 1, 0123', { selector: 'dd' })).toBeInTheDocument();
        expect(screen.queryByText('Land', { selector: 'dt' })).not.toBeInTheDocument();
        expect(screen.queryByText('Adresse fra Folkeregisteret')).not.toBeInTheDocument();
    });

    test('Viser utenlandsk adresse og land', () => {
        renderBrukerInformasjon(null, null, {
            adressetype: 'utenlandsk',
            adresse: 'Storgatan 2\n123 45 Stockholm',
            land: 'SE',
        });

        expect(screen.getByText('Storgatan 2 123 45 Stockholm')).toHaveClass('whitespace-pre-line');
        expect(screen.getByText('Land', { selector: 'dt' })).toBeInTheDocument();
        expect(screen.getByText('Sverige', { selector: 'dd' })).toBeInTheDocument();
        expect(screen.queryByText('Adresse fra Folkeregisteret')).not.toBeInTheDocument();
    });

    test('Tillater ikke adressefelter fra andre adressetyper', () => {
        type AdresseProps = ComponentProps<typeof Adressefelt>;

        expectTypeOf<{
            adressetype: 'freg';
            gate: string;
            postnummer: string;
        }>().not.toExtend<AdresseProps>();
        expectTypeOf<{
            adressetype: 'freg';
            adresse: string;
            land: string;
        }>().not.toExtend<AdresseProps>();
        expectTypeOf<{
            adressetype: 'norsk';
            gate: string;
            postnummer: string;
            adresse: string;
        }>().not.toExtend<AdresseProps>();
        expectTypeOf<{
            adressetype: 'utenlandsk';
            adresse: string;
            land: string;
            postnummer: string;
        }>().not.toExtend<AdresseProps>();
    });

    test('Skjuler adresse når hovedmottaker mangler', () => {
        renderBrukerInformasjon();

        expect(screen.queryByText('Adresse', { selector: 'dt' })).not.toBeInTheDocument();
        expect(screen.queryByText('Adresse fra Folkeregisteret')).not.toBeInTheDocument();
    });

    test('Viser alder', () => {
        renderBrukerInformasjon({});
        expect(screen.getByText(/42 år/)).toBeInTheDocument();
    });

    test('Viser fødselsnummer label når ikke D-nummer', () => {
        renderBrukerInformasjon({ personIdent: '01020312345' });
        const label = screen.getByText('Fødselsnummer', { selector: 'dt' });
        expect(label).toBeInTheDocument();
        expect(screen.getByText('010203 12345')).toBeInTheDocument();
    });

    test('Viser D-nummer label når D-nummer', () => {
        renderBrukerInformasjon({ personIdent: '40000012345' });
        const label = screen.getByText(/D-nummer$/i, { selector: 'dt' });
        expect(label).toBeInTheDocument();
        expect(screen.getByText('400000 12345')).toBeInTheDocument();
    });

    test('Viser dødsdato-tag når satt', () => {
        renderBrukerInformasjon({ dødsdato: '2024-12-31' });
        expect(screen.getByText('Dødsdato')).toBeInTheDocument();
        expect(screen.getByText('31.12.2024')).toBeInTheDocument();
    });

    test('Skjuler dødsdato når ikke satt', () => {
        renderBrukerInformasjon({ dødsdato: undefined });
        expect(screen.queryByText('Dødsdato')).not.toBeInTheDocument();
    });

    test('Viser institusjon og organisasjonsnummer formatert', () => {
        renderBrukerInformasjon({}, { navn: 'Test Institusjon', organisasjonsnummer: '987654321' });
        expect(screen.getByText('Test Institusjon')).toBeInTheDocument();
        expect(screen.getByText('987 654 321')).toBeInTheDocument();
        expect(screen.getByText('Organisasjonsnummer')).toBeInTheDocument();
    });

    test('Skjuler institusjon når ikke satt', () => {
        renderBrukerInformasjon({}, null);
        expect(screen.queryByText('Institusjon')).not.toBeInTheDocument();
        expect(screen.queryByText('Organisasjonsnummer')).not.toBeInTheDocument();
    });
});
