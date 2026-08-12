export interface MathExpressionSuggestion {
  aliases: string[];
  cursorOffset: number;
  detail: string;
  id: string;
  insertText: string;
  label: string;
  priority: number;
}

export interface AppliedMathExpressionSuggestion {
  cursorPosition: number;
  value: string;
}

export interface MathExpressionToken {
  end: number;
  start: number;
  text: string;
}

export const MATH_EXPRESSION_PLACEHOLDER = '例如：1/2、sqrt(2)、3*pi/4';

const TOKEN_PATTERN = /[A-Za-z\u4e00-\u9fffπ√]+$/u;
const IDENTIFIER_PATTERN = /[A-Za-z]+/g;
const ALLOWED_IDENTIFIERS = new Set([
  'abs',
  'acos',
  'asin',
  'atan',
  'cos',
  'e',
  'exp',
  'ln',
  'log',
  'pi',
  'sin',
  'sqrt',
  'tan',
]);
const FUNCTION_IDENTIFIERS = new Set([
  'abs',
  'acos',
  'asin',
  'atan',
  'cos',
  'exp',
  'ln',
  'log',
  'sin',
  'sqrt',
  'tan',
]);

function createSuggestion(
  id: string,
  label: string,
  insertText: string,
  cursorOffset: number,
  detail: string,
  aliases: string[],
  priority: number,
): MathExpressionSuggestion {
  return { aliases, cursorOffset, detail, id, insertText, label, priority };
}

export const MATH_EXPRESSION_SUGGESTIONS: MathExpressionSuggestion[] = [
  createSuggestion('sqrt', 'sqrt(x)', 'sqrt()', 5, '平方根，如 sqrt(2)', [
    'sqrt',
    'root',
    'genhao',
    '根号',
    '平方根',
    '√',
  ], 0),
  createSuggestion('sin', 'sin(x)', 'sin()', 4, '正弦函数', ['sin', 'zhengxian', '正弦'], 1),
  createSuggestion('cos', 'cos(x)', 'cos()', 4, '余弦函数', ['cos', 'yuxian', '余弦'], 2),
  createSuggestion('tan', 'tan(x)', 'tan()', 4, '正切函数', ['tan', 'zhengqie', '正切'], 3),
  createSuggestion('log', 'log(x)', 'log()', 4, '常用对数或按题意填写', ['log', 'duishu', '对数'], 4),
  createSuggestion('ln', 'ln(x)', 'ln()', 3, '自然对数', ['ln', 'ziranduishu', '自然对数'], 5),
  createSuggestion('abs', 'abs(x)', 'abs()', 4, '绝对值', ['abs', 'jueduizhi', '绝对值'], 6),
  createSuggestion('pi', 'pi', 'pi', 2, '圆周率', ['pi', 'pai', 'π', '派', '圆周率'], 7),
  createSuggestion('e', 'e', 'e', 1, '自然常数', ['e', '自然常数'], 8),
];

function normalizeQuery(value: string) {
  return value.trim().toLowerCase().replace(/π/g, 'pi').replace(/√/g, 'sqrt');
}

export function normalizeMathExpressionText(value: string) {
  return value
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/，/g, ',')
    .replace(/；/g, ';')
    .replace(/π/g, 'pi')
    .replace(/√\s*([A-Za-z0-9.]+)/g, 'sqrt($1)')
    .replace(/√/g, 'sqrt')
    .replace(/根号/g, 'sqrt')
    .replace(/派/g, 'pi')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=');
}

export function getMathExpressionToken(
  value: string,
  cursorPosition = value.length,
): MathExpressionToken | null {
  const end = Math.max(0, Math.min(cursorPosition, value.length));
  const match = value.slice(0, end).match(TOKEN_PATTERN);

  if (!match?.[0]) {
    return null;
  }

  return {
    end,
    start: end - match[0].length,
    text: match[0],
  };
}

export function getMathExpressionSuggestions(value: string, cursorPosition = value.length) {
  const token = getMathExpressionToken(value, cursorPosition);
  const query = normalizeQuery(token?.text ?? '');

  if (!query) {
    return [];
  }

  return MATH_EXPRESSION_SUGGESTIONS.map((suggestion) => {
    const score = suggestion.aliases.reduce<number | null>((bestScore, alias) => {
      const normalizedAlias = normalizeQuery(alias);
      const nextScore =
        normalizedAlias === query ? 0 : normalizedAlias.startsWith(query) ? 1 : null;

      return nextScore === null
        ? bestScore
        : bestScore === null
          ? nextScore
          : Math.min(bestScore, nextScore);
    }, null);

    return score === null ? null : { score, suggestion };
  })
    .filter((item): item is { score: number; suggestion: MathExpressionSuggestion } =>
      Boolean(item),
    )
    .sort((left, right) =>
      left.score - right.score || left.suggestion.priority - right.suggestion.priority,
    )
    .slice(0, 6)
    .map((item) => item.suggestion);
}

export function applyMathExpressionSuggestion(
  value: string,
  cursorPosition: number,
  suggestion: MathExpressionSuggestion,
): AppliedMathExpressionSuggestion {
  const token = getMathExpressionToken(value, cursorPosition);
  const start = token?.start ?? cursorPosition;
  const end = token?.end ?? cursorPosition;
  const nextValue = `${value.slice(0, start)}${suggestion.insertText}${value.slice(end)}`;

  return {
    cursorPosition: start + suggestion.cursorOffset,
    value: nextValue,
  };
}

function getBracketIssue(value: string) {
  const pairs: Record<string, string> = {
    ')': '(',
    ']': '[',
    '}': '{',
  };
  const opens = new Set(['(', '[', '{']);
  const stack: string[] = [];

  for (const char of value) {
    if (opens.has(char)) {
      stack.push(char);
      continue;
    }

    if (pairs[char] && stack.pop() !== pairs[char]) {
      return '括号不匹配，请检查左右括号。';
    }
  }

  return stack.length > 0 ? '表达式还没写完整，缺少右括号。' : null;
}

function getIdentifierIssue(value: string) {
  for (const match of value.matchAll(IDENTIFIER_PATTERN)) {
    const identifier = match[0].toLowerCase();
    const nextChar = value.slice((match.index ?? 0) + match[0].length).trimStart()[0];

    if (!ALLOWED_IDENTIFIERS.has(identifier)) {
      return `暂不支持“${match[0]}”，可以用 Tab 从联想中插入函数。`;
    }

    if (FUNCTION_IDENTIFIERS.has(identifier) && nextChar !== '(') {
      return `函数 ${identifier} 后面需要补上括号。`;
    }
  }

  return null;
}

export function getMathExpressionIssue(value: string) {
  const normalized = normalizeMathExpressionText(value).trim();

  if (!normalized) {
    return null;
  }

  if (!/^[0-9A-Za-z+\-*/^().,\s[\]{}=<>!;]+$/.test(normalized)) {
    return '包含暂不支持的字符，请改用数字、运算符或联想函数。';
  }

  const bracketIssue = getBracketIssue(normalized);
  if (bracketIssue) {
    return bracketIssue;
  }

  if (/^[*/^,;]/.test(normalized) || /[+\-*/^,;]$/.test(normalized)) {
    return '表达式还没写完整，请补全运算符两侧的内容。';
  }

  return getIdentifierIssue(normalized);
}

function replaceKnownFunctions(value: string) {
  let nextValue = value;

  for (let index = 0; index < 4; index += 1) {
    const previous = nextValue;
    nextValue = nextValue
      .replace(/\bsqrt\s*\(([^()]*)\)/g, '\\sqrt{$1}')
      .replace(/\babs\s*\(([^()]*)\)/g, '\\left|$1\\right|')
      .replace(
        /\b(sin|cos|tan|log|ln|exp|asin|acos|atan)\s*\(([^()]*)\)/g,
        (_, name: string, inner: string) => `\\${name}\\left(${inner}\\right)`,
      );

    if (nextValue === previous) {
      break;
    }
  }

  return nextValue;
}

function replaceSimpleFractions(value: string) {
  const operand = '(?:\\\\sqrt\\{[^{}]+\\}|\\\\[A-Za-z]+|[A-Za-z0-9.]+|\\([^()]+\\))';
  const fractionPattern = new RegExp(`(${operand})\\/(${operand})`, 'g');

  return value.replace(fractionPattern, '\\frac{$1}{$2}');
}

export function formatMathExpressionPreview(value: string) {
  const normalized = normalizeMathExpressionText(value).trim();

  if (!normalized) {
    return '';
  }

  const latex = replaceSimpleFractions(
    replaceKnownFunctions(normalized)
      .replace(/\bpi\b/g, '\\pi')
      .replace(/\*/g, '\\cdot ')
      .replace(/\^([A-Za-z0-9.]+)/g, '^{$1}'),
  );

  return `$${latex}$`;
}
