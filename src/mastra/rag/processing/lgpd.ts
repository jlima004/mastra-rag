import { extractHtmlBlocks, type RawLegalBlock } from './html.ts';
import { RagProcessingError } from './errors.ts';

export const LGPD_SOURCE_ID = 'br-planalto-lei-13709-2018';
export const LGPD_SNAPSHOT_URI = 'https://www2.camara.leg.br/legin/fed/lei/2018/lei-13709-14-agosto-2018-787077-normaatualizada-pl.html';
export const LGPD_EXTRACTOR = 'camara-lgpd-html@1';

export function extractLgpdBlocks(html: string): readonly RawLegalBlock[] {
  if (html.length > 5_000_000) throw new RagProcessingError('EXTRACT_UNSUPPORTED_HTML');
  // LibreOffice embeds the decorative crest as a long PNG data URI. The
  // ordinary bounded tag parser needs only the rest of the tag.
  const blocks = extractHtmlBlocks(html.replace(/(<img\s+src=")data:image\/png;base64,[a-z0-9+/=]+"/gi, '$1"'));
  const start = blocks.findIndex(block => /^Art\.\s+60\./iu.test(block.text)) + 1;
  const end = blocks.findIndex(block => /^Art\.\s+61\./iu.test(block.text));
  if (start <= 0 || end <= start || !/^“Art\.\s+7º/iu.test(blocks[start].text)) {
    throw new RagProcessingError('EXTRACT_UNSUPPORTED_HTML');
  }
  // Art. 60 reproduces amendments to another law. Keep the quotation as
  // continuation text so its incisos aren't identified as LGPD provisions.
  return [
    ...blocks.slice(0, start),
    { kind: 'text', text: blocks.slice(start, end).map(block => block.text).join(' ') },
    ...blocks.slice(end),
  ];
}
