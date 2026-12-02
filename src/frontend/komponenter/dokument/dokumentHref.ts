import type { DokumentHentDokumentData } from '@/generated-new';

import { client } from '@/generated-new/client.gen';

const DOKUMENT_URL: DokumentHentDokumentData['url'] =
    '/api/v1/dokumenter/journalpost/{journalpostId}/dokument/{dokumentInfoId}';

export const dokumentHref = (journalpostId: string, dokumentId: string): string =>
    client.buildUrl({ url: DOKUMENT_URL, path: { journalpostId, dokumentInfoId: dokumentId } });
