import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * Colours and fonts come from one tokens file (src/theme/tokens.ts, with the palette it re-exports from
 * palette.generated.ts). No screen, game or component writes a colour or a font name of its own, so a change to the
 * brand is a change to the tokens only.
 */
const SRC = join(__dirname, '..', '..');
const THEME = join(SRC, 'theme');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === '__tests__' || p === THEME ? [] : files(p);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [p] : [];
  });
}

const COLOUR = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i;
const FONT = /['"`]Plex-[A-Za-z]+['"`]|IBM Plex/;

describe('colours and fonts have one source', () => {
  const sources = files(SRC).map((p) => ({ p: relative(SRC, p), lines: readFileSync(p, 'utf8').split('\n') }));

  it('reads every colour from the tokens', () => {
    const found = sources.flatMap(({ p, lines }) => lines.flatMap((l, i) => (COLOUR.test(l) && !/^\s*(\/\/|\/?\*)/.test(l) ? [`${p}:${i + 1}: ${l.trim()}`] : [])));
    expect(found).toEqual([]);
  });

  it('reads every font from the tokens', () => {
    const found = sources.flatMap(({ p, lines }) => lines.flatMap((l, i) => (FONT.test(l) && !/^\s*(\/\/|\/?\*)/.test(l) ? [`${p}:${i + 1}: ${l.trim()}`] : [])));
    expect(found).toEqual([]);
  });

  it('scans the whole app', () => {
    expect(sources.length).toBeGreaterThan(100);
  });
});
