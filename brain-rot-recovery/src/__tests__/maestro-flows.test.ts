import fs from 'fs';
import path from 'path';

/**
 * The Maestro device flows (e2e/maestro) cannot run without a phone or emulator, so this
 * checks them statically: every element id they tap exists as a testID in the app, every
 * sub-flow they call exists, and every deep link opens a real route.
 */
const ROOT = path.join(__dirname, '..', '..');
const FLOWS = path.join(ROOT, 'e2e', 'maestro');
const SRC = path.join(ROOT, 'src');

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === '__tests__' ? [] : walk(p);
    return /\.tsx?$/.test(e.name) ? [p] : [];
  });
}

const source = walk(SRC)
  .map((f) => fs.readFileSync(f, 'utf8'))
  .join('\n');
// testID="x" on an element, or testID: 'x' in an options object (actions, list rows).
const literalIds = new Set([...source.matchAll(/testID(?:=|:\s*)["']([^"']+)["']/g)].map((m) => m[1]));
const templatePrefixes = [...source.matchAll(/testID=\{`([^`$]*)\$\{/g)].map((m) => m[1]);
const flowFiles = fs.readdirSync(FLOWS).filter((f) => f.endsWith('.yaml'));
const routes = walk(path.join(SRC, 'app')).map((f) =>
  path
    .relative(path.join(SRC, 'app'), f)
    .replace(/\.tsx?$/, '')
    .replace(/\(.*?\)\//g, '')
    .replace(/(^|\/)index$/, '')
    .replace(/(^|\/)_layout$/, ''),
);

function routeExists(link: string): boolean {
  const p = link.replace(/^brainrotrecovery:\/\//, '').replace(/\?.*$/, '');
  return routes.some((r) => {
    if (r === p) return true;
    const re = new RegExp('^' + r.replace(/\[[^\]]+\]/g, '[^/]+') + '$');
    return re.test(p);
  });
}

describe('Maestro flows match the app', () => {
  it('has the flows the release checklist asks for', () => {
    for (const f of [
      '01-first-run',
      '03-play-and-result',
      '05-auto-pause',
      '07-wellness-breathing',
      '09-assessment',
      '10-every-game',
      '11-personal-best',
      '12-language-theme',
      '13-notifications',
      '14-delete-data',
      '15-help',
    ]) {
      expect(flowFiles).toContain(`${f}.yaml`);
    }
  });

  it.each(flowFiles)('%s: every id, sub-flow and deep link exists', (file) => {
    const text = fs.readFileSync(path.join(FLOWS, file), 'utf8');
    expect(text).toMatch(/^appId: com\.brainrotrecovery\.app$/m);

    // An id may list alternatives ("game-start|gate-locked"): each must exist.
    const ids = [...text.matchAll(/\bid: "([^"]+)"/g)].flatMap((m) => m[1].split('|'));
    const missing = ids.filter((id) => !literalIds.has(id) && !templatePrefixes.some((p) => p && id.startsWith(p)));
    expect(missing).toEqual([]);

    const subFlows = [...text.matchAll(/(?:runFlow|file):\s*([\w.-]+\.yaml)/g)].map((m) => m[1]);
    for (const s of subFlows) expect(flowFiles).toContain(s);

    const links = [...text.matchAll(/openLink: "([^"]+)"/g)].map((m) => m[1].replace('${GAME}', 'reaction'));
    for (const l of links) expect([l, routeExists(l)]).toEqual([l, true]);
  });

  it('10-every-game covers every game in the catalog', () => {
    const types = fs.readFileSync(path.join(SRC, 'core', 'types.ts'), 'utf8');
    const ids = [...types.match(/GAME_IDS = \[([\s\S]*?)\]/)![1].matchAll(/'([a-z-]+)'/g)].map((m) => m[1]);
    const flow = fs.readFileSync(path.join(FLOWS, '10-every-game.yaml'), 'utf8');
    const played = [...flow.matchAll(/GAME: ([a-z-]+)/g)].map((m) => m[1]);
    expect(ids).toHaveLength(28);
    expect(played.sort()).toEqual([...ids].sort());
  });
});
