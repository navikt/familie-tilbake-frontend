import type { JSX } from 'react';
import type { EndretKravgrunnlag } from '@/generated';
import type {
    BehandlingOppdaterFaktaData,
    FaktaOmFeilutbetaling,
    FaktaPeriode,
} from '@/generated-new';

import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, vi } from 'vitest';

import { FagsakContext } from '@/context/FagsakContext';
import { TestBehandlingProvider } from '@/testdata/behandlingContextFactory';
import { lagBehandling } from '@/testdata/behandlingFactory';
import { lagFagsak } from '@/testdata/fagsakFactory';
import { createTestQueryClient } from '@/testutils/queryTestUtils';

import { FaktaSkjema } from './FaktaSkjema';

const faktaOmFeilutbetaling = (
    overrides?: Partial<FaktaOmFeilutbetaling>
): FaktaOmFeilutbetaling => ({
    feilutbetaling: {
        beløp: 6900,
        fom: '1969-04-20',
        tom: '1969-04-31',
        revurdering: {
            årsak: 'Ukjent',
            vedtaksdato: '2025-12-01',
            resultat: 'INNVILGET',
        },
    },
    tidligereVarsletBeløp: 6900,
    muligeRettsligGrunnlag: [
        {
            bestemmelse: {
                nøkkel: 'ANNET',
                beskrivelse: 'Annet',
            },
            grunnlag: [
                {
                    nøkkel: 'ANNET_FRITEKST',
                    beskrivelse: 'Annet fritekst',
                },
            ],
        },
    ],
    perioder: [
        {
            id: 'unik',
            fom: '1969-04-20',
            tom: '1969-04-31',
            feilutbetaltBeløp: 6900,
            splittbarePerioder: [],
            rettsligGrunnlag: [
                {
                    bestemmelse: 'ANNET',
                    grunnlag: 'ANNET_FRITEKST',
                },
            ],
        },
    ],
    ferdigvurdert: false,
    status4xRettsgebyret: 'OVER',
    rettsgebyrÅrFraSaksbehandler: null,
    vurdering: {
        årsak: null,
        oppdaget: undefined,
    },
    ...overrides,
});

const lagEndretPeriodeIKravgrunnlag = (
    gammeltBeløp: number,
    nyttBeløp: number
): FaktaPeriode['endringIKravgrunnlag'] =>
    ({
        type: 'endret_periode',
        fom: '1969-04-20',
        tom: '1969-04-31',
        gammelPeriode: {
            fom: '1969-04-20',
            tom: '1969-04-31',
        },
        gammeltBeløp,
        nyttBeløp,
    }) satisfies FaktaPeriode['endringIKravgrunnlag'];

const renderFakta = (
    overrides?: Partial<FaktaOmFeilutbetaling>,
    stateOverrides?: { behandlingILesemodus?: boolean }
): Promise<BehandlingOppdaterFaktaData> => {
    const client = createTestQueryClient();
    const mutationBody = new Promise<BehandlingOppdaterFaktaData>(resolve => {
        client.setMutationDefaults(['oppdaterFakta'], {
            mutationFn: async (fakta: BehandlingOppdaterFaktaData) => {
                resolve(fakta);
                return faktaOmFeilutbetaling({
                    ferdigvurdert: true,
                });
            },
        });
    });

    render(
        <FagsakContext value={lagFagsak()}>
            <TestBehandlingProvider
                behandling={lagBehandling({ behandlingId: 'unik' })}
                stateOverrides={stateOverrides}
            >
                <QueryClientProvider client={client}>
                    <FaktaSkjema faktaOmFeilutbetaling={faktaOmFeilutbetaling(overrides)} />
                </QueryClientProvider>
            </TestBehandlingProvider>
        </FagsakContext>
    );

    return mutationBody;
};

const nesteKnapp = (): HTMLElement =>
    screen.getByRole('button', { name: 'Gå videre til forhåndsvarselsteget' });
const oppdagetDato = (): HTMLElement =>
    screen.getByRole('textbox', {
        name: 'Når ble feilutbetalingen oppdaget?',
    });
const årsakBeskrivelse = (): HTMLElement =>
    screen.getByRole('textbox', {
        name: 'Årsak til feilutbetalingen',
    });

describe('Fakta om feilutbetaling', () => {
    let user: ReturnType<typeof userEvent.setup>;
    beforeAll(() => {
        user = userEvent.setup({ delay: null });
    });

    describe('Rettslig grunnlag', () => {
        test('Markerer en ny periode grønn i fem sekunder uten å miste fokus', () => {
            vi.useFakeTimers();

            try {
                renderFakta({
                    perioder: [
                        {
                            ...faktaOmFeilutbetaling().perioder[0],
                            endringIKravgrunnlag: {
                                type: 'ny_periode',
                                fom: '1969-04-20',
                                tom: '1969-04-31',
                                beløp: 6900,
                            },
                        },
                    ],
                });

                const nyPeriodeRad = within(screen.getByRole('table')).getByRole('row', {
                    name: /20\.04\.1969/,
                });
                const bestemmelsefelt = within(nyPeriodeRad).getByRole('combobox', {
                    name: 'Velg bestemmelse',
                });
                bestemmelsefelt.focus();

                expect(nyPeriodeRad).toHaveClass('bg-ax-bg-success-soft!');
                expect(bestemmelsefelt).toHaveFocus();

                act(() => vi.advanceTimersByTime(4999));
                expect(nyPeriodeRad).toHaveClass('bg-ax-bg-success-soft!');

                act(() => vi.advanceTimersByTime(1));
                expect(nyPeriodeRad).not.toHaveClass('bg-ax-bg-success-soft!');
                expect(bestemmelsefelt).toHaveFocus();
            } finally {
                vi.useRealTimers();
            }
        });

        test.each([
            {
                gammeltBeløp: 5900,
                nyttBeløp: 6900,
                ikonnavn: 'Beløpet er økt',
                farge: 'success',
            },
            {
                gammeltBeløp: 7900,
                nyttBeløp: 6900,
                ikonnavn: 'Beløpet er redusert',
                farge: 'danger',
            },
        ])(
            'Markerer endret beløp med tag og retningspil',
            ({ gammeltBeløp, nyttBeløp, ikonnavn, farge }) => {
                vi.useFakeTimers();

                try {
                    renderFakta({
                        perioder: [
                            {
                                ...faktaOmFeilutbetaling().perioder[0],
                                endringIKravgrunnlag: lagEndretPeriodeIKravgrunnlag(
                                    gammeltBeløp,
                                    nyttBeløp
                                ),
                            },
                        ],
                    });

                    const periodeRad = within(screen.getByRole('table')).getByRole('row', {
                        name: /20\.04\.1969/,
                    });
                    const markertBeløp = within(periodeRad)
                        .getByText('6 900')
                        .closest('.aksel-tag');

                    expect(markertBeløp).toHaveAttribute('data-color', farge);
                    expect(within(periodeRad).getByTitle(ikonnavn)).toBeInTheDocument();

                    act(() => vi.advanceTimersByTime(5000));

                    expect(markertBeløp).toHaveAttribute('data-color', farge);
                    expect(within(periodeRad).getByTitle(ikonnavn)).toBeInTheDocument();
                } finally {
                    vi.useRealTimers();
                }
            }
        );

        test('Oppdaterer beløp og retning når fakta oppdateres på nytt', () => {
            const client = createTestQueryClient();
            const wrapMedProviders = (fakta: FaktaOmFeilutbetaling): JSX.Element => (
                <FagsakContext value={lagFagsak()}>
                    <TestBehandlingProvider behandling={lagBehandling({ behandlingId: 'unik' })}>
                        <QueryClientProvider client={client}>
                            <FaktaSkjema faktaOmFeilutbetaling={fakta} />
                        </QueryClientProvider>
                    </TestBehandlingProvider>
                </FagsakContext>
            );
            const lagFaktaMedBeløpsendring = (
                feilutbetaltBeløp: number,
                gammeltBeløp: number
            ): FaktaOmFeilutbetaling =>
                faktaOmFeilutbetaling({
                    perioder: [
                        {
                            ...faktaOmFeilutbetaling().perioder[0],
                            feilutbetaltBeløp,
                            endringIKravgrunnlag: lagEndretPeriodeIKravgrunnlag(
                                gammeltBeløp,
                                feilutbetaltBeløp
                            ),
                        },
                    ],
                });

            const { rerender } = render(wrapMedProviders(lagFaktaMedBeløpsendring(7900, 6900)));
            const periodeRad = within(screen.getByRole('table')).getByRole('row', {
                name: /20\.04\.1969/,
            });

            expect(within(periodeRad).getByText('7 900')).toBeInTheDocument();
            expect(within(periodeRad).getByTitle('Beløpet er økt')).toBeInTheDocument();

            rerender(wrapMedProviders(lagFaktaMedBeløpsendring(5900, 7900)));

            expect(within(periodeRad).getByText('5 900')).toBeInTheDocument();
            expect(within(periodeRad).getByTitle('Beløpet er redusert')).toBeInTheDocument();
            expect(within(periodeRad).queryByText('7 900')).not.toBeInTheDocument();
        });

        test('Skjuler en ny periode frem til kravgrunnlaget er bekreftet', () => {
            const client = createTestQueryClient();
            const endretKravgrunnlag: EndretKravgrunnlag = {
                gammeltBeløp: 6900,
                nyttBeløp: 8100,
                gammelPeriode: {
                    fom: '1969-04-20',
                    tom: '1969-04-31',
                    fomMåned: '1969-04',
                    tomMåned: '1969-04',
                },
                nyPeriode: {
                    fom: '1969-05-01',
                    tom: '1969-05-31',
                    fomMåned: '1969-05',
                    tomMåned: '1969-05',
                },
                endringer: [],
            };
            const wrapMedProviders = (
                fakta: FaktaOmFeilutbetaling,
                skjulNyePerioder: boolean
            ): JSX.Element => (
                <FagsakContext value={lagFagsak()}>
                    <TestBehandlingProvider
                        behandling={lagBehandling({
                            behandlingId: 'unik',
                            endretKravgrunnlag: skjulNyePerioder ? endretKravgrunnlag : undefined,
                        })}
                    >
                        <QueryClientProvider client={client}>
                            <FaktaSkjema faktaOmFeilutbetaling={fakta} />
                        </QueryClientProvider>
                    </TestBehandlingProvider>
                </FagsakContext>
            );
            const opprinneligFakta = faktaOmFeilutbetaling();
            const faktaMedNyPeriode = faktaOmFeilutbetaling({
                perioder: [
                    ...opprinneligFakta.perioder,
                    {
                        ...opprinneligFakta.perioder[0],
                        id: 'ny-periode',
                        fom: '1969-05-01',
                        tom: '1969-05-31',
                        feilutbetaltBeløp: 1200,
                        endringIKravgrunnlag: {
                            type: 'ny_periode',
                            fom: '1969-05-01',
                            tom: '1969-05-31',
                            beløp: 1200,
                        },
                    },
                ],
            });

            const { rerender } = render(wrapMedProviders(opprinneligFakta, false));
            expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(2);

            rerender(wrapMedProviders(faktaMedNyPeriode, true));
            expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(2);

            rerender(wrapMedProviders(faktaMedNyPeriode, false));

            const tabell = within(screen.getByRole('table'));
            expect(tabell.getAllByRole('row')).toHaveLength(3);
            expect(tabell.getByRole('row', { name: /01\.05\.1969–31\.05\.1969/ })).toHaveClass(
                'bg-ax-bg-success-soft!'
            );
        });

        test('Forhåndsutfylt rettslig grunnlag fra backend', () => {
            renderFakta();

            const bestemmelse = screen.getByRole('combobox', { name: 'Velg bestemmelse' });
            expect(bestemmelse).toHaveTextContent('Annet');
            expect(bestemmelse).toHaveValue('ANNET');

            const grunnlag = screen.getByRole('combobox', { name: 'Velg grunnlag' });
            expect(grunnlag).toHaveTextContent('Annet fritekst');
            expect(grunnlag).toHaveValue('ANNET_FRITEKST');
        });

        test('Defaults hentes fra input objekt', () => {
            renderFakta({
                vurdering: {
                    årsak: 'Svindel',
                    oppdaget: {
                        av: 'NAV',
                        dato: '2020-04-20',
                        beskrivelse: 'Fant et dokument under bordet.',
                    },
                },
            });

            expect(årsakBeskrivelse()).toHaveValue('Svindel');
            expect(oppdagetDato()).toHaveValue('20.04.2020');

            expect(screen.getByRole('radio', { name: 'Nav' })).toBeChecked();
            expect(screen.getByRole('radio', { name: 'Bruker' })).not.toBeChecked();
            const oppdagetBeskrivelse = screen.getByRole('textbox', {
                name: 'Hvordan ble feilutbetalingen oppdaget?',
            });
            expect(oppdagetBeskrivelse).toHaveValue('Fant et dokument under bordet.');
        });

        test('Submit form with all values', async () => {
            const mutationBody = renderFakta();

            await user.type(årsakBeskrivelse(), 'årsak');
            await user.type(oppdagetDato(), '20.04.2020');

            await user.click(screen.getByRole('radio', { name: 'Nav' }));
            await user.type(
                screen.getByRole('textbox', { name: 'Hvordan ble feilutbetalingen oppdaget?' }),
                'hvordan'
            );

            await user.click(nesteKnapp());

            await expect(mutationBody).resolves.toEqual({
                path: { behandlingId: 'unik' },
                body: {
                    perioder: [
                        {
                            id: 'unik',
                            rettsligGrunnlag: [
                                { bestemmelse: 'ANNET', grunnlag: 'ANNET_FRITEKST' },
                            ],
                        },
                    ],
                    vurdering: {
                        årsak: 'årsak',
                        oppdaget: {
                            av: 'NAV',
                            beskrivelse: 'hvordan',
                            dato: '2020-04-20',
                        },
                    },
                    rettsgebyrÅrFraSaksbehandler: null,
                },
            });
        });

        test('Bytter til submit knapp ', async () => {
            renderFakta({
                vurdering: {
                    årsak: 'Toast',
                    oppdaget: {
                        av: 'NAV',
                        dato: '2020-04-20',
                        beskrivelse: 'VI OPPDAGET EN FEIL!!!!',
                    },
                },
                ferdigvurdert: true,
            });

            expect(nesteKnapp()).toHaveAttribute('type', 'button');

            await user.clear(oppdagetDato());

            expect(nesteKnapp()).toHaveAttribute('type', 'submit');
        });

        test('Bytting av bestemmelse i rettslig grunnlag', async () => {
            renderFakta({
                muligeRettsligGrunnlag: [
                    {
                        bestemmelse: { nøkkel: 'B1', beskrivelse: 'ok' },
                        grunnlag: [{ nøkkel: 'G1', beskrivelse: 'ok' }],
                    },
                    {
                        bestemmelse: { nøkkel: 'B2', beskrivelse: 'ok' },
                        grunnlag: [
                            { nøkkel: 'G2', beskrivelse: 'ok' },
                            { nøkkel: 'G3', beskrivelse: 'ok' },
                        ],
                    },
                ],
                perioder: [
                    {
                        id: 'unik',
                        fom: '2025-04-01',
                        tom: '2025-04-30',
                        feilutbetaltBeløp: 0,
                        splittbarePerioder: [],
                        rettsligGrunnlag: [{ bestemmelse: 'B1', grunnlag: 'G1' }],
                    },
                ],
            });

            expect(screen.getByRole('combobox', { name: 'Velg grunnlag' })).toHaveValue('G1');
            await user.selectOptions(
                screen.getByRole('combobox', { name: 'Velg bestemmelse' }),
                'B2'
            );
            expect(screen.getByRole('combobox', { name: 'Velg grunnlag' })).not.toHaveValue();
        });

        test('Ingen forhåndsutfylt rettslig grunnlag', async () => {
            renderFakta({
                muligeRettsligGrunnlag: [
                    {
                        bestemmelse: { nøkkel: 'B1', beskrivelse: 'ok' },
                        grunnlag: [{ nøkkel: 'G1', beskrivelse: 'ok' }],
                    },
                    {
                        bestemmelse: { nøkkel: 'B2', beskrivelse: 'ok' },
                        grunnlag: [{ nøkkel: 'G2', beskrivelse: 'ok' }],
                    },
                ],
                perioder: [
                    {
                        id: 'unik',
                        fom: '2025-04-01',
                        tom: '2025-04-30',
                        feilutbetaltBeløp: 0,
                        splittbarePerioder: [],
                        rettsligGrunnlag: [],
                    },
                ],
                vurdering: {
                    årsak: 'en tekst',
                    oppdaget: {
                        av: 'NAV',
                        dato: '2020-04-20',
                        beskrivelse: 'VI OPPDAGET EN FEIL!!!!',
                    },
                },
            });

            await user.click(nesteKnapp());

            const bestemmelseDropdown = async (): Promise<HTMLElement> =>
                await screen.findByRole('combobox', {
                    name: 'Velg bestemmelse',
                });
            expect(await bestemmelseDropdown()).not.toHaveValue();
            expect(await bestemmelseDropdown()).toBeInvalid();
            expect(await bestemmelseDropdown()).toHaveAccessibleDescription(
                'Du må fylle inn en verdi'
            );

            await user.type(
                screen.getByRole('combobox', {
                    name: 'Velg bestemmelse',
                }),
                'B1'
            );

            await user.click(nesteKnapp());
            const grunnlagDropdown = screen.getByRole('combobox', { name: 'Velg grunnlag' });
            expect(grunnlagDropdown).not.toHaveValue();
            expect(grunnlagDropdown).toBeInvalid();
            expect(grunnlagDropdown).toHaveAccessibleDescription('Du må fylle inn en verdi');
        });

        test('Datofelt valideres ved unblur', async () => {
            renderFakta();

            fireEvent.change(årsakBeskrivelse(), {
                target: { value: 'Ny årsak' },
            });

            fireEvent.click(nesteKnapp());

            const oppdagetDato = await screen.findByRole('textbox', {
                name: 'Når ble feilutbetalingen oppdaget?',
            });
            expect(oppdagetDato).toBeInvalid();
            expect(oppdagetDato).toHaveAccessibleDescription(
                'Du må skrive en dato på denne måten: dd.mm.åååå'
            );
        });

        test('Viser fortsatt "Neste" dersom fakta ikke er ferdigvurdert, men uendret', () => {
            renderFakta({
                ferdigvurdert: false,
            });

            const submitKnapp = nesteKnapp();
            expect(submitKnapp).toHaveAttribute('type', 'submit');
            expect(submitKnapp).toHaveTextContent('Neste');
        });

        test('Viser nesteknapp dersom fakta er ferdigvurdert og uendret', () => {
            renderFakta({
                ferdigvurdert: true,
                vurdering: {
                    årsak: 'Begrunnelse',
                    oppdaget: {
                        av: 'NAV',
                        dato: '2020-04-20',
                        beskrivelse: 'VI OPPDAGET EN FEIL!!!!',
                    },
                },
            });

            const submitKnapp = nesteKnapp();
            expect(submitKnapp).toHaveAttribute('type', 'button');
            expect(submitKnapp).toHaveTextContent('Neste');
        });

        test('Valg av dato med musepeker - skal revalidere etter valg', async () => {
            renderFakta({
                vurdering: {
                    årsak: 'test',
                    oppdaget: {
                        av: 'NAV',
                        dato: null,
                        beskrivelse: 'test',
                    },
                },
            });

            const datoSelector = async (): Promise<HTMLElement> =>
                await screen.findByRole('textbox', { name: 'Når ble feilutbetalingen oppdaget?' });

            fireEvent.change(await datoSelector(), { target: { value: 'lol' } });
            fireEvent.click(nesteKnapp());
            expect(await datoSelector()).toHaveAccessibleDescription(
                'Du må skrive en dato på denne måten: dd.mm.åååå'
            );

            fireEvent.click(screen.getByRole('button', { name: 'Åpne datovelger' }));
            fireEvent.change(screen.getByRole('combobox', { name: 'År' }), {
                target: { value: '2020' },
            });
            fireEvent.change(screen.getByRole('combobox', { name: 'Måned' }), {
                target: { value: 'januar' },
            });
            fireEvent.click(screen.getByRole('button', { name: 'onsdag 1' }));

            expect(await datoSelector()).toHaveValue('01.01.2020');
            expect(await datoSelector()).not.toHaveAccessibleDescription();
        });
    });

    describe('Siste utbetalingsår (status4xRettsgebyret)', () => {
        const rettsgebyrÅr = (): HTMLElement =>
            screen.getByRole('combobox', { name: /Hvilket år var siste utbetaling\?/ });

        test('Vises ikke når status4xRettsgebyret ikke er usikker', () => {
            renderFakta({ status4xRettsgebyret: 'OVER' });

            expect(
                screen.queryByRole('combobox', { name: 'Hvilket år var siste utbetaling?' })
            ).not.toBeInTheDocument();
        });

        test('Vises når status4xRettsgebyret er USIKKER og forhåndsutfylles fra backend', () => {
            renderFakta({
                status4xRettsgebyret: 'USIKKER',
                rettsgebyrÅrFraSaksbehandler: 2022,
                perioder: [
                    {
                        id: 'unik',
                        fom: '2020-04-20',
                        tom: '2020-04-30',
                        feilutbetaltBeløp: 6900,
                        splittbarePerioder: [],
                        rettsligGrunnlag: [{ bestemmelse: 'ANNET', grunnlag: 'ANNET_FRITEKST' }],
                    },
                ],
            });

            expect(rettsgebyrÅr()).toHaveValue('2022');
        });

        test('Året kan ikke være før første faktaperiode sin fom', () => {
            vi.useFakeTimers();
            vi.setSystemTime(new Date('2023-06-15'));
            renderFakta({
                status4xRettsgebyret: 'USIKKER',
                rettsgebyrÅrFraSaksbehandler: null,
                perioder: [
                    {
                        id: 'unik',
                        fom: '2021-04-20',
                        tom: '2021-04-30',
                        feilutbetaltBeløp: 6900,
                        splittbarePerioder: [],
                        rettsligGrunnlag: [{ bestemmelse: 'ANNET', grunnlag: 'ANNET_FRITEKST' }],
                    },
                ],
            });

            const valgbareÅr = within(rettsgebyrÅr())
                .getAllByRole('option')
                .map(option => option.textContent);

            // Kun år fra og med første faktaperiode sin fom (2021) til inneværende år (2023)
            expect(valgbareÅr).toEqual(['Velg år', '2023', '2022', '2021']);
            expect(valgbareÅr).not.toContain('2020');

            vi.useRealTimers();
        });

        test('Setter valgt år i submit-body', async () => {
            const mutationBody = renderFakta({
                status4xRettsgebyret: 'USIKKER',
                rettsgebyrÅrFraSaksbehandler: null,
                perioder: [
                    {
                        id: 'unik',
                        fom: '2020-04-20',
                        tom: '2020-04-30',
                        feilutbetaltBeløp: 6900,
                        splittbarePerioder: [],
                        rettsligGrunnlag: [{ bestemmelse: 'ANNET', grunnlag: 'ANNET_FRITEKST' }],
                    },
                ],
                vurdering: {
                    årsak: 'årsak',
                    oppdaget: {
                        av: 'NAV',
                        dato: '2020-04-20',
                        beskrivelse: 'hvordan',
                    },
                },
            });

            await user.selectOptions(rettsgebyrÅr(), '2021');
            await user.click(nesteKnapp());

            await expect(mutationBody).resolves.toMatchObject({
                body: { rettsgebyrÅrFraSaksbehandler: 2021 },
            });
        });

        test('Er readonly i lesemodus', () => {
            renderFakta({ status4xRettsgebyret: 'USIKKER' }, { behandlingILesemodus: true });

            expect(rettsgebyrÅr().closest('.aksel-form-field')).toHaveClass(
                'aksel-form-field--readonly'
            );
        });

        test('Viser feilmelding ved submit uten valgt år', async () => {
            renderFakta({
                status4xRettsgebyret: 'USIKKER',
                rettsgebyrÅrFraSaksbehandler: null,
                vurdering: {
                    årsak: 'årsak',
                    oppdaget: {
                        av: 'NAV',
                        dato: '2020-04-20',
                        beskrivelse: 'beskrivelse',
                    },
                },
            });

            await user.click(nesteKnapp());

            expect(rettsgebyrÅr()).toHaveAccessibleDescription(
                /Du må velge år for siste utbetaling/
            );
        });

        test('Sender null når status4xRettsgebyret er OVER selv om backend har en tallverdi', async () => {
            const mutationBody = renderFakta({
                status4xRettsgebyret: 'OVER',
                rettsgebyrÅrFraSaksbehandler: 0,
                vurdering: {
                    årsak: 'årsak',
                    oppdaget: {
                        av: 'NAV',
                        dato: '2020-04-20',
                        beskrivelse: 'beskrivelse',
                    },
                },
            });

            await user.click(nesteKnapp());

            await expect(mutationBody).resolves.toMatchObject({
                body: { rettsgebyrÅrFraSaksbehandler: null },
            });
        });
    });

    describe('Start på nytt', () => {
        test('Skjemadata nullstilles når faktaOmFeilutbetaling oppdateres med tomme verdier', () => {
            const utfyltFakta = faktaOmFeilutbetaling({
                vurdering: {
                    årsak: 'Svindel',
                    oppdaget: {
                        av: 'NAV',
                        dato: '2020-04-20',
                        beskrivelse: 'Fant et dokument under bordet.',
                    },
                },
                ferdigvurdert: true,
            });

            const nullstiltFakta = faktaOmFeilutbetaling({
                vurdering: {
                    årsak: null,
                    oppdaget: undefined,
                },
                ferdigvurdert: false,
            });

            const client = createTestQueryClient();
            client.setMutationDefaults(['oppdaterFakta'], {
                mutationFn: async () => utfyltFakta,
            });

            const wrapMedProviders = (fakta: FaktaOmFeilutbetaling): JSX.Element => (
                <FagsakContext value={lagFagsak()}>
                    <TestBehandlingProvider behandling={lagBehandling({ behandlingId: 'unik' })}>
                        <QueryClientProvider client={client}>
                            <FaktaSkjema
                                key={String(fakta.ferdigvurdert)}
                                faktaOmFeilutbetaling={fakta}
                            />
                        </QueryClientProvider>
                    </TestBehandlingProvider>
                </FagsakContext>
            );

            const { rerender } = render(wrapMedProviders(utfyltFakta));

            expect(årsakBeskrivelse()).toHaveValue('Svindel');
            expect(screen.getByRole('radio', { name: 'Nav' })).toBeChecked();
            expect(oppdagetDato()).toHaveValue('20.04.2020');
            expect(
                screen.getByRole('textbox', { name: 'Hvordan ble feilutbetalingen oppdaget?' })
            ).toHaveValue('Fant et dokument under bordet.');

            // Simulerer at faktaOmFeilutbetaling oppdateres med nullstilt data, slik det gjøres ved start på nytt
            rerender(wrapMedProviders(nullstiltFakta));

            expect(årsakBeskrivelse()).toHaveValue('');
            expect(screen.getByRole('radio', { name: 'Nav' })).not.toBeChecked();
            expect(screen.getByRole('radio', { name: 'Bruker' })).not.toBeChecked();
            expect(oppdagetDato()).toHaveValue('');
            expect(
                screen.getByRole('textbox', { name: 'Hvordan ble feilutbetalingen oppdaget?' })
            ).toHaveValue('');
        });
    });
});
