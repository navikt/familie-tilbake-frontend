import type { FC, MouseEvent, ReactNode } from 'react';

import { ExternalLinkIcon } from '@navikt/aksel-icons';
import { Link, Loader } from '@navikt/ds-react';

import { useÅpneDokument } from './useÅpneDokument';

type Props = {
    journalpostId: string;
    dokumentId: string;
    children: ReactNode;
    sporingsklikk: () => void;
    beskrivelse?: string;
    className?: string;
};

export const DokumentLenke: FC<Props> = ({
    journalpostId,
    dokumentId,
    children,
    beskrivelse,
    sporingsklikk,
    className,
}: Props) => {
    const { href, henter, åpneDokument } = useÅpneDokument(journalpostId, dokumentId);

    return (
        <Link
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-busy={henter}
            className={className}
            onClick={(event: MouseEvent<HTMLAnchorElement>): void => {
                sporingsklikk();
                åpneDokument(event);
            }}
        >
            {children}
            <span className="sr-only">{beskrivelse && `: ${beskrivelse}`} (åpnes i ny fane)</span>
            {henter ? (
                <Loader size="xsmall" title="Henter dokument" />
            ) : (
                <ExternalLinkIcon aria-hidden />
            )}
        </Link>
    );
};
