const MATH_COMMAND_REPLACEMENTS: Array<[string, string]> = [
  ['theta', 'θ'],
  ['alpha', 'α'],
  ['beta', 'β'],
  ['gamma', 'γ'],
  ['Delta', 'Δ'],
  ['pi', 'π'],
  ['sin', 'sin '],
  ['cos', 'cos '],
  ['tan', 'tan '],
  ['log', 'log '],
  ['ln', 'ln '],
  ['times', '×'],
  ['cdot', '×'],
  ['div', '÷'],
  ['le', '≤'],
  ['ge', '≥'],
  ['neq', '≠'],
  ['approx', '≈'],
  ['pm', '±'],
  ['infty', '∞'],
];

const SUPERSCRIPTS: Record<string, string> = {
  '+': '⁺',
  '-': '⁻',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function toSuperscript(value: string) {
  return value
    .split('')
    .map((character) => SUPERSCRIPTS[character] ?? character)
    .join('');
}

function normalizeLatexExpression(expression: string) {
  let value = expression.trim();

  value = value.replace(/\\text\s*\{([^{}]*)\}/g, '$1');
  value = value.replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '$1/$2');
  value = value.replace(/\^\s*\\circ/g, '°');
  value = value.replace(/\^\s*\{([+\-\d]+)\}/g, (_, power: string) =>
    toSuperscript(power),
  );
  value = value.replace(/\^\s*([+\-\d])/g, (_, power: string) =>
    toSuperscript(power),
  );

  for (const [command, replacement] of MATH_COMMAND_REPLACEMENTS) {
    value = value.replace(
      new RegExp(`\\\\${escapeRegExp(command)}\\b`, 'g'),
      replacement,
    );
  }

  return value
    .replace(/\\([a-zA-Z]+)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeInlineMathText(text: string) {
  return text.replace(/\$([^$\n]+)\$/g, (_, expression: string) =>
    normalizeLatexExpression(expression),
  );
}

const SKIP_INLINE_MATH_TAGS = new Set([
  'code',
  'pre',
  'script',
  'style',
  'textarea',
]);

export function normalizeInlineMathInHtml(html: string) {
  const tagPattern = /<\/?([a-zA-Z][\w:-]*)\b[^>]*>/g;
  let cursor = 0;
  let output = '';
  let skippedTag: string | null = null;

  for (const match of html.matchAll(tagPattern)) {
    const tag = match[1].toLowerCase();
    const tagText = match[0];
    const tagStart = match.index ?? 0;
    const text = html.slice(cursor, tagStart);

    output += skippedTag ? text : normalizeInlineMathText(text);
    output += tagText;

    if (SKIP_INLINE_MATH_TAGS.has(tag)) {
      const isClosing = /^<\//.test(tagText);
      if (!skippedTag && !isClosing) {
        skippedTag = tag;
      } else if (skippedTag === tag && isClosing) {
        skippedTag = null;
      }
    }

    cursor = tagStart + tagText.length;
  }

  const tail = html.slice(cursor);
  return output + (skippedTag ? tail : normalizeInlineMathText(tail));
}
