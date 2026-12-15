import type { Tilleggsmottaker } from '@/generated-new';

import { render, screen, within } from '@testing-library/react';

import { BehandlingContext } from '@/context/BehandlingContext';
import { ToggleName } from '@/context/TogglesContext';
import { lagBehandling } from '@/testdata/behandlingFactory';
import { lagFagsak } from '@/testdata/fagsakFactory';
import { TestTogglesProvider } from '@/testdata/togglesContextFactory';

import { Brevmottakere } from './Brevmottakere';
import { TestQueryProviderMedPoststeder } from './TestQueryProviderMedPoststeder';

const { hentFagsak } = vi.hoisted(() => ({ hentFagsak: vi.fn() }));

vi.mock('@/context/FagsakContext', () => ({ useFagsak: hentFagsak }));

const renderBrevmottakere = (
    tilleggsmottaker?: Tilleggsmottaker | null,
    brevmottakerePåskrudd = true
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
            <BehandlingContext value={lagBehandling()}>
                <Brevmottakere />
            </BehandlingContext>
        </TestTogglesProvider>,
        { wrapper: TestQueryProviderMedPoststeder }
    );
};

describe('Brevmottakere', () => {
    test.each(['verge', 'fullmektig'] as const)(
        'Viser %s fra fagsakens brevmottakere med backendens diskriminator',
        type => {
            renderBrevmottakere({
                id: '12345678-1234-4234-8234-123456789012',
                tilleggsmottakerType: type,
                mottaker: {
                    mottakerType: 'manuell',
                    navn: 'Kari Nordmann',
                    mottaker: { adressetype: 'norsk', gate: 'Storgata 1', postnummer: '0123' },
                },
            });

            const boks = screen.getByRole('region', {
                name: type === 'verge' ? 'Verge-informasjon' : 'Fullmektig-informasjon',
            });
            expect(within(boks).getByText('Kari Nordmann')).toBeInTheDocument();
            expect(within(boks).getByText('Storgata 1, 0123 Oslo')).toBeInTheDocument();
            expect(screen.getByRole('heading', { name: 'Mottaker' })).toBeInTheDocument();
        }
    );

    test.each([undefined, null])('Skjuler tilleggsmottaker når den mangler (%s)', mottaker => {
        renderBrevmottakere(mottaker);

        expect(screen.queryByRole('heading', { name: 'Verge' })).not.toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Fullmektig' })).not.toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Mottaker' })).toBeInTheDocument();
    });
});
