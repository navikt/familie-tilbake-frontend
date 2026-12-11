import type { Vilkårsperiode } from './typer';

import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { vi } from 'vitest';

import { useGlobalAlertStore } from '@/stores/globalAlertStore';

import { VilkårsvurderingPeriodeListe } from './VilkårsvurderingPeriodeListe';

const lagPeriode = (overstyr: Partial<Vilkårsperiode> = {}): Vilkårsperiode => ({
    id: 'periode-1',
    fom: '01.01.2024',
    tom: '31.01.2024',
    feilutbetalt: 1000,
    vurdering: 'IKKE_VURDERT',
    resultat: 'FULL_TILBAKEKREVING',
    rettsligGrunnlag: [],
    ...overstyr,
});

const renderListe = (
    perioder: Vilkårsperiode[],
    valgtPeriodeId: Vilkårsperiode['id'] | undefined = undefined,
    setValgtPeriodeId: (periodeId: Vilkårsperiode['id'] | undefined) => void = vi.fn()
): void => {
    render(
        <VilkårsvurderingPeriodeListe
            perioder={perioder}
            erUnder4xRettsgebyr={false}
            valgtPeriodeId={valgtPeriodeId}
            setValgtPeriodeId={setValgtPeriodeId}
        />
    );
};

describe('VilkårsvurderingPeriodeListe', () => {
    test('burde rendre én knapp per periode', () => {
        renderListe([
            lagPeriode({ id: 'mars' }),
            lagPeriode({ id: 'april' }),
            lagPeriode({ id: 'mai' }),
        ]);

        expect(screen.getAllByRole('button')).toHaveLength(3);
    });

    test('burde vise overskriften "Periode" når det er én periode', () => {
        renderListe([lagPeriode()]);

        expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Periode');
    });

    test('burde vise overskriften "Perioder" når det er flere perioder', () => {
        renderListe([lagPeriode({ id: 'a' }), lagPeriode({ id: 'b' })]);

        expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Perioder');
    });

    test('burde telle antall vurderte perioder', () => {
        renderListe([
            lagPeriode({ id: 'a', vurdering: 'GOD_TRO' }),
            lagPeriode({ id: 'b', vurdering: 'IKKE_VURDERT' }),
            lagPeriode({ id: 'c', vurdering: 'FORSETT' }),
        ]);

        expect(screen.getByRole('heading', { level: 2 }).parentElement).toHaveTextContent(
            '2 av 3 vurdert'
        );
    });

    test('burde vise vurderingsetiketten for perioden', () => {
        renderListe([lagPeriode({ vurdering: 'GOD_TRO' })]);

        expect(screen.getByText('God tro')).toBeInTheDocument();
    });

    test('burde vise egen etikett for burde forstått', () => {
        renderListe([lagPeriode({ vurdering: 'BURDE_FORSTÅTT' })]);

        expect(screen.getByText('Burde forstått')).toBeInTheDocument();
        expect(screen.queryByText('Forsto')).not.toBeInTheDocument();
    });

    test('burde vise resultatetiketten når perioden har et resultat', () => {
        renderListe([lagPeriode({ vurdering: 'FORSETT' })]);

        expect(screen.getByText('Full tilbakekreving')).toBeInTheDocument();
    });

    test('burde ikke vise resultatetiketten når perioden ikke er vurdert', () => {
        renderListe([lagPeriode({ vurdering: 'IKKE_VURDERT' })]);

        expect(screen.queryByText('Full tilbakekreving')).not.toBeInTheDocument();
    });

    test('burde ikke vise resultatetiketten for en foreldet periode', () => {
        renderListe([lagPeriode({ vurdering: 'FORELDET', resultat: 'INGEN_TILBAKEKREVING' })]);

        expect(screen.getByText('Foreldet')).toBeInTheDocument();
        expect(screen.queryByText('Ingen tilbakekreving')).not.toBeInTheDocument();
    });

    test('burde ikke vise varseltrekant ved beløpet kun fordi perioden er foreldet', () => {
        renderListe([lagPeriode({ vurdering: 'FORELDET' })]);

        expect(screen.getByText(/Feilutbetalt:/).querySelector('svg')).not.toBeInTheDocument();
    });

    test('burde ikke vise varseltrekant ved beløpet for andre perioder over fire ganger rettsgebyret', () => {
        renderListe([lagPeriode({ vurdering: 'GOD_TRO' })]);

        expect(screen.getByText(/Feilutbetalt:/).querySelector('svg')).not.toBeInTheDocument();
    });

    test('burde markere den valgte perioden med aria-pressed', () => {
        const valgtPeriode = lagPeriode({ id: 'april', fom: '01.04.2024' });
        renderListe([lagPeriode({ id: 'mars' }), valgtPeriode], valgtPeriode.id);

        const valgtKnapp = screen.getByRole('button', { name: /01.04./ });
        expect(valgtKnapp).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getAllByRole('button', { pressed: false })).toHaveLength(1);
    });

    test('burde inkludere vurdering og resultat i knappens tilgjengelige navn', () => {
        renderListe([lagPeriode({ vurdering: 'GOD_TRO', resultat: 'INGEN_TILBAKEKREVING' })]);

        const knapp = screen.getByRole('button');
        expect(knapp).toHaveAccessibleName(/Vurdering: God tro\./);
        expect(knapp).toHaveAccessibleName(/Resultat: Ingen tilbakekreving\./);
    });

    test('burde kalle setValgtPeriodeId med periodens id ved klikk', async () => {
        const setValgtPeriodeId = vi.fn();
        renderListe(
            [lagPeriode({ id: 'mars' }), lagPeriode({ id: 'april' })],
            undefined,
            setValgtPeriodeId
        );

        await userEvent.click(screen.getAllByRole('button')[1]);

        expect(setValgtPeriodeId).toHaveBeenCalledExactlyOnceWith('april');
        expect(useGlobalAlertStore.getState().alerts).toHaveLength(0);
    });

    test('burde velge en foreldet periode ved klikk uten å vise en global advarsel', async () => {
        const setValgtPeriodeId = vi.fn();
        renderListe(
            [lagPeriode({ id: 'foreldet', vurdering: 'FORELDET' }), lagPeriode({ id: 'aktiv' })],
            'aktiv',
            setValgtPeriodeId
        );

        const kort = screen.getByRole('button', { name: /Vurdering: Foreldet/ });
        expect(kort).toBeEnabled();
        expect(kort).toHaveClass('select-text');

        await userEvent.click(kort);

        expect(setValgtPeriodeId).toHaveBeenCalledExactlyOnceWith('foreldet');
        expect(useGlobalAlertStore.getState().alerts).toHaveLength(0);
    });

    test('burde gi foreldede periodekort fokus og forklare hvorfor de ikke kan vurderes', async () => {
        renderListe([
            lagPeriode({ id: 'foreldet', vurdering: 'FORELDET' }),
            lagPeriode({ id: 'aktiv', vurdering: 'IKKE_VURDERT' }),
        ]);

        await userEvent.tab();

        const kort = screen.getByRole('button', { name: /Vurdering: Foreldet/ });
        expect(kort).toHaveFocus();
        expect(kort).toHaveAccessibleName(/Perioden kan ikke vurderes fordi den er foreldet\./);
        expect(useGlobalAlertStore.getState().alerts).toHaveLength(0);

        await userEvent.tab();

        expect(screen.getByRole('button', { name: /Vurdering: Ikke vurdert/ })).toHaveFocus();
        expect(screen.getByRole('button', { name: /Vurdering: Ikke vurdert/ })).not.toHaveAttribute(
            'aria-describedby'
        );
    });

    test.each(['{Enter}', ' '])('burde velge en foreldet periode ved tastetrykk %s', async tast => {
        const setValgtPeriodeId = vi.fn();
        renderListe([lagPeriode({ vurdering: 'FORELDET' })], undefined, setValgtPeriodeId);

        await userEvent.tab();
        await userEvent.keyboard(tast);

        expect(setValgtPeriodeId).toHaveBeenCalledExactlyOnceWith('periode-1');
        expect(screen.getByRole('button', { name: /Vurdering: Foreldet/ })).toHaveFocus();
        expect(useGlobalAlertStore.getState().alerts).toHaveLength(0);
    });

    test('burde vise rettslig grunnlag når det finnes', () => {
        renderListe([lagPeriode({ rettsligGrunnlag: ['§ 22-15', '§ 4-5'] })]);

        const knapp = screen.getByRole('button');
        expect(within(knapp).getByText('§ 22-15, § 4-5')).toBeInTheDocument();
    });
});
