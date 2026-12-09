import type { Hendelse } from '@/generated-new';

import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';

import { BehandlingContext } from '@/context/BehandlingContext';
import { FagsakContext } from '@/context/FagsakContext';
import { lagBehandling } from '@/testdata/behandlingFactory';
import { lagFagsak } from '@/testdata/fagsakFactory';
import { createTestQueryClient } from '@/testutils/queryTestUtils';

import { Hendelser } from './Hendelser';

const lagHendelse = (overstyring: Partial<Hendelse> = {}): Hendelse => ({
    tittel: 'Behandling opprettet',
    opprettet: '2026-11-10T09:30:00',
    rolle: 'VEDTAKSLØSNING',
    rolleIdent: null,
    beskrivelse: null,
    ekstraInfo: {},
    ...overstyring,
});

describe('Hendelser', () => {
    test('skal vise hendelsene som steg i prosessen med nyeste først', () => {
        render(
            <Hendelser
                hendelser={[
                    lagHendelse({
                        tittel: 'Behandling opprettet',
                        opprettet: '2026-11-10T09:30:00',
                    }),
                    lagHendelse({ tittel: 'Vedtak fattet', opprettet: '2026-11-12T14:15:00' }),
                    lagHendelse({ tittel: 'Varsel sendt', opprettet: '2026-11-11T10:00:00' }),
                ]}
            />
        );

        const steg = within(screen.getByRole('list', { name: 'Historikk' })).getAllByRole(
            'listitem'
        );
        expect(steg).toHaveLength(3);
        expect(steg[0]).toHaveTextContent('Vedtak fattet');
        expect(steg[1]).toHaveTextContent('Varsel sendt');
        expect(steg[2]).toHaveTextContent('Behandling opprettet');
    });

    test('skal vise tidspunkt, rolle, beskrivelse og ekstra informasjon', () => {
        render(
            <Hendelser
                hendelser={[
                    lagHendelse({
                        tittel: 'Sendt til beslutter',
                        opprettet: '2026-11-12T14:15:00',
                        rolle: 'SAKSBEHANDLER',
                        rolleIdent: 'Z999999',
                        beskrivelse: 'Første linje\nAndre linje',
                        ekstraInfo: {},
                    }),
                ]}
            />
        );

        expect(screen.getByText('12.11.2026 kl. 14:15')).toBeInTheDocument();
        expect(screen.getByText('Saksbehandler Z999999')).toBeInTheDocument();
        expect(screen.getByText(/Første linje\s+Andre linje/)).toBeInTheDocument();
    });

    test('skal vise ny frist for uttalelse i tittelen', () => {
        render(
            <Hendelser
                hendelser={[
                    lagHendelse({
                        tittel: 'Ny frist for uttalelse',
                        ekstraInfo: {
                            NY_FRIST_FOR_UTTALELSE: '2026-12-15',
                        },
                    }),
                ]}
            />
        );

        expect(screen.getByText('Ny frist for uttalelse: 15.12.2026')).toBeInTheDocument();
    });

    test('skal lenke til dokumentet i ny fane uten å vise dokument-id-ene', () => {
        render(
            <QueryClientProvider client={createTestQueryClient()}>
                <FagsakContext value={lagFagsak()}>
                    <BehandlingContext value={lagBehandling({ behandlingId: 'behandling-1' })}>
                        <Hendelser
                            hendelser={[
                                lagHendelse({
                                    tittel: 'Varsel sendt',
                                    ekstraInfo: {
                                        JOURNALPOST_ID: '123',
                                        DOKUMENTINFO_ID: '456',
                                    },
                                }),
                            ]}
                        />
                    </BehandlingContext>
                </FagsakContext>
            </QueryClientProvider>
        );

        const dokumentlenke = screen.getByRole('link', {
            name: 'Åpne dokumentet: Varsel sendt (åpnes i ny fane)',
        });
        expect(dokumentlenke).toHaveAttribute(
            'href',
            '/familie-tilbake/api/v1/dokumenter/journalpost/123/dokument/456'
        );
        expect(dokumentlenke).toHaveAttribute('target', '_blank');
        expect(dokumentlenke).toHaveAttribute('rel', 'noopener noreferrer');
        expect(screen.queryByRole('button', { name: /Åpne dokument/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(screen.queryByText(/JOURNALPOST_ID|DOKUMENTINFO_ID/)).not.toBeInTheDocument();
    });

    test.each<Hendelse['ekstraInfo']>([
        { JOURNALPOST_ID: '123' },
        { DOKUMENTINFO_ID: '456' },
        { JOURNALPOST_ID: '', DOKUMENTINFO_ID: '456' },
        { JOURNALPOST_ID: '123', DOKUMENTINFO_ID: '' },
    ])('skal ikke vise dokumentlenke når en id mangler eller er tom: %j', ekstraInfo => {
        render(<Hendelser hendelser={[lagHendelse({ ekstraInfo })]} />);

        expect(screen.queryByRole('link', { name: /Åpne dokument/ })).not.toBeInTheDocument();
    });

    test('skal vise melding når det ikke finnes hendelser', () => {
        render(<Hendelser hendelser={[]} />);

        expect(screen.getByText('Det finnes ingen historikk')).toBeInTheDocument();
        expect(screen.queryByRole('list')).not.toBeInTheDocument();
    });
});
