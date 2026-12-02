import { render, screen } from '@testing-library/react';

import { DokumentLenke } from './DokumentLenke';

describe('DokumentLenke', () => {
    test('lenker direkte til PDF-en i ny fane', () => {
        render(
            <DokumentLenke
                journalpostId="123"
                dokumentId="456"
                beskrivelse="Varsel sendt"
                sporingsklikk={vi.fn()}
            >
                Åpne dokument
            </DokumentLenke>
        );

        const lenke = screen.getByRole('link', {
            name: 'Åpne dokument: Varsel sendt (åpnes i ny fane)',
        });
        expect(lenke).toHaveAttribute(
            'href',
            '/familie-tilbake/api/v1/dokumenter/journalpost/123/dokument/456'
        );
        expect(lenke).toHaveAttribute('target', '_blank');
    });
});
