import type { Tilleggsmottaker } from '@/generated-new';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { BehandlingContext } from '@/context/BehandlingContext';
import { ToggleName } from '@/context/TogglesContext';
import { lagBehandling } from '@/testdata/behandlingFactory';
import { lagFagsak } from '@/testdata/fagsakFactory';
import { TestTogglesProvider } from '@/testdata/togglesContextFactory';

import { Brevmottakere } from './Brevmottakere';
import { TestQueryProviderMedPoststeder } from './testutils/TestQueryProviderMedPoststeder';

const { hentFagsak } = vi.hoisted(() => ({ hentFagsak: vi.fn() }));

vi.mock('@/context/FagsakContext', () => ({ useFagsak: hentFagsak }));

const renderBrevmottakere = (
    tilleggsmottaker?: Tilleggsmottaker | null,
    brevmottakerePåskrudd = true,
    kanEndres = true
): void => {
    hentFagsak.mockReturnValue({
        ...lagFagsak(),
        brevmottakere:
            tilleggsmottaker === undefined
                ? undefined
                : {
                      hovedmottaker: { adressetype: 'freg' },
                      tilleggsmottaker: tilleggsmottaker && {
                          id: tilleggsmottaker.id,
                          tilleggsmottaker: tilleggsmottaker.tilleggsmottakerType,
                          mottaker: tilleggsmottaker.mottaker,
                      },
                  },
    });

    render(
        <TestTogglesProvider påskrudde={brevmottakerePåskrudd ? [ToggleName.Brevmottakere] : []}>
            <BehandlingContext value={lagBehandling({ kanEndres })}>
                <Brevmottakere />
            </BehandlingContext>
        </TestTogglesProvider>,
        { wrapper: TestQueryProviderMedPoststeder }
    );
};

describe('Brevmottakere', () => {
    const verge = {
        id: '12345678-1234-4234-8234-123456789012',
        tilleggsmottakerType: 'verge',
        mottaker: {
            mottakerType: 'manuell',
            navn: 'Kari Nordmann',
            mottaker: { adressetype: 'norsk', gate: 'Storgata 1', postnummer: '0123' },
        },
    } satisfies Tilleggsmottaker;

    test.each(['verge', 'fullmektig'] as const)(
        'Viser %s fra fagsakens brevmottakere med backendens diskriminator',
        type => {
            renderBrevmottakere({ ...verge, tilleggsmottakerType: type });

            const boks = screen.getByRole('region', {
                name: type === 'verge' ? 'Verge-informasjon' : 'Fullmektig-informasjon',
            });
            expect(within(boks).getByText(verge.mottaker.navn)).toBeInTheDocument();
            expect(within(boks).getByText('Storgata 1, 0123 Oslo')).toBeInTheDocument();
            expect(screen.getByRole('heading', { name: 'Mottaker' })).toBeInTheDocument();
        }
    );

    const leggTil = 'Legg til verge eller fullmektig';
    test('viser valideringsfeil frem til mottakertype er valgt', async () => {
        const user = userEvent.setup();
        renderBrevmottakere(null);
        await user.click(screen.getByRole('button', { name: leggTil }));
        const dialog = within(screen.getByRole('dialog', { name: leggTil }));
        expect(dialog.queryByRole('textbox', { name: 'Navn' })).not.toBeInTheDocument();
        await user.click(dialog.getByRole('button', { name: 'Legg til' }));
        expect(await dialog.findByText('Velg mottakertype')).toBeInTheDocument();
        await user.click(dialog.getByRole('radio', { name: 'Fullmektig' }));
        expect(dialog.queryByText('Velg mottakertype')).not.toBeInTheDocument();
        expect(dialog.getByRole('textbox', { name: 'Navn' })).toBeVisible();
    });

    test('hindrer en ekstra tilleggsmottaker og viser melding', async () => {
        const user = userEvent.setup();
        renderBrevmottakere(verge);
        await user.click(screen.getByRole('button', { name: leggTil }));
        expect(screen.getByRole('status')).toHaveTextContent('Du må fjerne vergen');
        expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts).toContain(
            screen.getByRole('status')
        );
    });

    test.each([
        [false, true],
        [true, false],
    ])('skjuler handlinger med toggle=%s og kanEndres=%s', (toggle, kanEndres) => {
        renderBrevmottakere(verge, toggle, kanEndres);
        expect(screen.queryByRole('button', { name: leggTil })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Rediger verge' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Fjern verge' })).not.toBeInTheDocument();
    });

    test.each([undefined, null])('Skjuler tilleggsmottaker når den mangler (%s)', mottaker => {
        renderBrevmottakere(mottaker);

        expect(screen.queryByRole('heading', { name: 'Verge' })).not.toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Fullmektig' })).not.toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Mottaker' })).toBeInTheDocument();
    });
});
