import type { Item, Option } from './engine';
import type { CriticalThinkingStrings } from './strings';

const fill = (tpl: string, vars: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);

/** The question (or statement) of an item, in the player's language. */
export function itemText(s: CriticalThinkingStrings, item: Item): string {
  const cx = s.contexts[item.context];
  const q = item.question;
  const at = (i: number) => (i >= 0 ? i : 0);
  const vars: Record<string, string> = {
    entity: cx.entity,
    entities: cx.entities,
    metric: cx.metric,
    per: cx.per,
    E: cx.names[at(q.e)],
    E1: cx.names[at(q.e)],
    E2: cx.names[at(q.e2)],
    in: cx.inCols[at(q.col)],
    from: cx.cols[at(q.col)],
    to: cx.cols[at(q.col2)],
    p: String(q.value ?? ''),
  };
  if (q.kind === 'statement') {
    const tpl = q.statement === 'unknown' ? cx.unknown[q.unknownIdx ?? 0] : s.st[q.statement ?? 'future'];
    return fill(tpl, vars);
  }
  if (q.kind === 'pct') return fill(q.down ? s.q.pctDown : s.q.pctUp, vars);
  return fill(s.q[q.kind], vars);
}

export function optionText(s: CriticalThinkingStrings, item: Item, o: Option, verdicts: { true: string; false: string }): string {
  const cx = s.contexts[item.context];
  switch (o.t) {
    case 'entity':
      return cx.names[o.v];
    case 'col':
      return cx.cols[o.v];
    case 'num':
      return o.unit === '%' ? `${o.v}%` : o.unit === '×' ? `${o.v}×` : String(o.v);
    case 'verdict':
      return o.v === 'cant' ? s.cantTell : verdicts[o.v];
  }
}
