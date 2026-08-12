const HAS_MARKDOWN_MATH = /(?:\$|\\\(|\\\[)/;
const MATH_EXPRESSION_PATTERN =
  /(^|[（(：:\s])([A-Za-z0-9][A-Za-z0-9().+\-*/^=\s]*[=+\-*/^][A-Za-z0-9().+\-*/^=\s]*[A-Za-z0-9)])/g;

function normalizeLatexExpression(value: string) {
  return value
    .trim()
    .replace(/\s+/g, '')
    .replace(/([A-Za-z0-9]+)\s*\/\s*([A-Za-z0-9]+)/g, '\\frac{$1}{$2}')
    .replace(/\^([A-Za-z0-9]+)/g, '^{$1}');
}

export function formatMathForMarkdown(value: string) {
  if (HAS_MARKDOWN_MATH.test(value)) {
    return value;
  }

  return value.replace(
    MATH_EXPRESSION_PATTERN,
    (match, prefix: string, expression: string) => {
      const latex = normalizeLatexExpression(expression);
      return latex ? `${prefix}$${latex}$` : match;
    },
  );
}
