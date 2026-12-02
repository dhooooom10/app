// «متّزن» amount formatter — mirrors tools-muttazin/currency.py. No dependencies.
// formatAmount(-86, {digits:'latn'}) → { sign:'−', number:'86.00' }   render as: sign + <RiyalIcon/> + number
export function formatAmount(amount, { digits = 'latn', decimals = 2, sign = 'auto', compact = false, lang = 'ar' } = {}) {
  let s = amount < 0 ? '−' : (sign === 'always' && amount > 0 ? '+' : '');
  const v = Math.abs(amount);
  let number;
  if (compact && v >= 10000) {
    const big = v >= 1e6;
    const n = (big ? v / 1e6 : v / 1e3).toFixed(1).replace(/\.0$/, '');
    const unit = lang === 'ar' ? (big ? 'مليون' : 'ألف') : (big ? 'M' : 'K');
    // Arabic: unit between the riyal sign and the number inside the LTR run → reads «12.5 ألف ⃁» in RTL
    number = lang === 'ar' ? `${unit} \u2066${n}\u2069` : `${n}${unit}`;  // LRI…PDI keeps the number from being reordered
  } else {
    number = v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  }
  if (digits === 'arab') number = number.replace(/[0-9.,]/g, c => '٠١٢٣٤٥٦٧٨٩'['0123456789'.indexOf(c)] ?? (c === ',' ? '٬' : '٫'));
  return { sign: s, number };
}
// When a font ships U+20C1, use the character; until then render currency/sar-symbol.svg at 0.82em wide,
// 0.22em before the number, baseline-aligned (see tokens.css .muttazin-riyal).
export const RIYAL_CHAR = '⃁';
