import type { HovedmottakerAdresse } from '@/generated-new';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { FagsakContext } from '@/context/FagsakContext';
import { useGlobalAlertStore } from '@/stores/globalAlertStore';
import { lagFagsak } from '@/testdata/fagsakFactory';

import { TestQueryProviderMedPoststeder } from '../testutils/TestQueryProviderMedPoststeder';
import { RedigerAdresse } from './RedigerAdresse';

const { sendAdresse } = vi.hoisted(() => ({ sendAdresse: vi.fn() }));
vi.mock(import('@/generated-new/@tanstack/react-query.gen'), async original => ({
    ...(await original()),
    brevmottakerEndreHovedmottakerMutation: () => ({ mutationFn: sendAdresse }),
}));

const dialogNavn = 'Rediger adressen til mottakeren';
const redigerKnapp = (): HTMLElement => screen.getByRole('button', { name: dialogNavn });
const dialog = (): HTMLElement => screen.getByRole('dialog', { name: dialogNavn });
const lagreKnapp = (): HTMLElement => within(dialog()).getByRole('button', { name: 'Lagre' });
const manuellAdresseValg = (): HTMLElement =>
    within(dialog()).getByRole('radio', { name: 'Registrer manuell adresse' });
const folkeregisterValg = (): HTMLElement =>
    within(dialog()).getByRole('radio', { name: 'Adressen fra Folkeregisteret' });

const åpne = async (adresse: HovedmottakerAdresse): Promise<ReturnType<typeof userEvent.setup>> => {
    const user = userEvent.setup();
    render(
        <FagsakContext value={lagFagsak()}>
            <RedigerAdresse adresse={adresse} />
        </FagsakContext>,
        { wrapper: TestQueryProviderMedPoststeder }
    );
    await user.click(redigerKnapp());
    return user;
};

const sti = { tilbakekrevingId: 'tilbakekreving-1' };

beforeEach(() => {
    sendAdresse.mockReset();
});

test('avbryt forkaster utkastet uten å endre adressen', async () => {
    const user = await åpne({ adressetype: 'freg' });
    await user.click(manuellAdresseValg());
    await user.click(lagreKnapp());
    expect(await screen.findByText('Skriv gatenavn og nummer')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Avbryt' }));
    await user.click(redigerKnapp());
    expect(folkeregisterValg()).toBeChecked();
    expect(sendAdresse).not.toHaveBeenCalled();
});

test('slår opp sted og lagrer norsk adresse fra manuell registrering', async () => {
    const user = await åpne({ adressetype: 'freg' });
    await user.click(manuellAdresseValg());
    await user.type(screen.getByRole('textbox', { name: 'Gatenavn og nummer' }), 'Storgata 1');
    await user.type(screen.getByRole('textbox', { name: 'Postnummer' }), '0123');
    const sted = screen.getByRole('textbox', { name: 'Sted' });
    expect(sted).toBeEnabled();
    await user.type(sted, 'Bergen');
    expect(sted).toHaveFocus();
    expect(sted).toHaveValue('Oslo');
    await user.click(lagreKnapp());
    expect(sendAdresse.mock.calls[0]?.[0]).toEqual({
        path: sti,
        body: { adressetype: 'norsk', gate: 'Storgata 1', postnummer: '0123' },
    });
});

test('bytter land og sender bare feltene for utenlandsk adresse', async () => {
    const user = await åpne({ adressetype: 'norsk', gate: 'Storgata 1', postnummer: '0123' });
    await user.click(screen.getByRole('combobox', { name: 'Norge' }));
    await user.click(screen.getByRole('option', { name: 'Sverige' }));
    await user.type(
        screen.getByRole('textbox', { name: 'Full adresse' }),
        'Storgatan 2, Stockholm'
    );
    await user.click(lagreKnapp());
    expect(sendAdresse.mock.calls[0]?.[0]).toEqual({
        path: sti,
        body: { adressetype: 'utenlandsk', adresse: 'Storgatan 2, Stockholm', land: 'SE' },
    });
});

test('kan gå tilbake til Folkeregisteret og viser backendfeilen hvis lagring avvises', async () => {
    const feil = { tittel: 'Endring avvist', melding: 'Saken er avsluttet' };
    sendAdresse.mockRejectedValue({ response: { data: feil } });
    const user = await åpne({ adressetype: 'utenlandsk', land: 'SE', adresse: 'Storgatan 2' });
    await user.click(folkeregisterValg());
    await user.click(lagreKnapp());
    expect(sendAdresse.mock.calls[0]?.[0]).toEqual({ path: sti, body: { adressetype: 'freg' } });
    const varsel = within(await within(dialog()).findByRole('alert'));
    expect(varsel.getByRole('heading')).toHaveTextContent(feil.tittel);
    expect(varsel.getByText(feil.melding)).toBeInTheDocument();
    expect(useGlobalAlertStore.getState().alerts[0]).toMatchObject({
        status: 'error',
        title: feil.tittel,
        message: feil.melding,
    });
});
