import type { FC, ReactNode } from 'react';

import { ExternalLinkIcon } from '@navikt/aksel-icons';
import { Link } from '@navikt/ds-react';

import { dokumentHref } from './dokumentHref';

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
}: Props) => (
    <Link
        href={dokumentHref(journalpostId, dokumentId)}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        onClick={sporingsklikk}
    >
        {children}
        <span className="sr-only">{beskrivelse && `: ${beskrivelse}`} (åpnes i ny fane)</span>
        <ExternalLinkIcon aria-hidden />
    </Link>
);
