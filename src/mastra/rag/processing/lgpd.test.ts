import assert from 'node:assert/strict';
import test from 'node:test';
import { SOURCE_MANIFEST } from '../contracts/manifest.ts';
import { normalizeLegalBlocks } from './legal.ts';
import { extractLgpdBlocks, LGPD_SOURCE_ID } from './lgpd.ts';

test('LGPD preserves nested and suffixed units and keeps quoted amendments under art. 60', () => {
  const html = '<img src="data:image/png;base64,' + 'A'.repeat(9000) + '">' +
    '<p>Art. 4º Exemplo.</p><p>§ 2º-A. Regra 🧪.</p>' +
    '<p>V-A - Exigência;</p><p>a) condição.</p>' +
    '<p>Art. 60. Outra lei passa a vigorar com as seguintes alterações:</p>' +
    '<p>“Art. 7º ...........</p><p>II - redação de outra lei.”</p>' +
    '<p>Art. 61. Exemplo final.</p>';
  const source = SOURCE_MANIFEST.find(entry => entry.sourceId === LGPD_SOURCE_ID)!;
  const normalized = normalizeLegalBlocks(extractLgpdBlocks(html), source);
  assert.deepEqual(normalized.blocks.map(block => block.locator), [
    'lgpd:art4', 'lgpd:art4:par2-a', 'lgpd:art4:par2-a:inc5-a',
    'lgpd:art4:par2-a:inc5-a:alia', 'lgpd:art60', 'lgpd:art60', 'lgpd:art61',
  ]);
  for (const block of normalized.blocks) {
    assert.equal(normalized.normalizedText.slice(block.start, block.end), block.text);
  }
  assert.match(normalized.normalizedText, /II - redação de outra lei/);
});
