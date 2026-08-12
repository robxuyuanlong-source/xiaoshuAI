import { DatabaseSync } from 'node:sqlite';
import { detectLearningDomainFromText } from '../src/lib/learningDomain.ts';
import { selectInteractiveTemplate } from '../src/lib/interactiveTemplateLibrary.ts';

function parseLimit(rawValue) {
  const value = Number.parseInt(rawValue ?? '', 10);
  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }

  return value;
}

function normalizePreview(content) {
  return content.replace(/\s+/g, ' ').trim();
}

function guessTheme(content) {
  const checks = [
    ['数列级数', [/数列/, /级数/, /收敛/, /递推/]],
    ['几何', [/几何/, /三角形/, /圆/, /向量几何/, /立体/]],
    ['三角函数', [/三角/, /正弦/, /余弦/, /tan/, /sin/, /cos/]],
    ['极限', [/极限/, /趋近/, /无穷小/, /洛必达/]],
    ['微分方程', [/微分方程/, /常微分/, /dy\/dx/, /解方程/]],
    ['复数', [/复数/, /虚数/, /辐角/, /模长/]],
    ['统计推断', [/置信区间/, /假设检验/, /抽样分布/, /统计量/]],
    ['线性代数其他', [/特征值/, /特征向量/, /子空间/, /正交/, /投影/]],
    ['解析几何', [/抛物线/, /椭圆/, /双曲线/, /解析几何/]],
  ];

  for (const [theme, patterns] of checks) {
    if (patterns.some((pattern) => pattern.test(content))) {
      return theme;
    }
  }

  return '其他数学';
}

const db = new DatabaseSync('data/app.db', { readonly: true });
const limit = parseLimit(process.argv[2]);
const limitClause = limit ? ` LIMIT ${limit}` : '';
const rows = db
  .prepare(
    `
      SELECT
        m.id,
        m.content,
        m.created_at,
        s.id AS session_id,
        s.teaching_mode
      FROM chat_messages m
      JOIN chat_sessions s ON s.id = m.session_id
      WHERE m.role = 'user'
      ORDER BY m.created_at DESC${limitClause}
    `,
  )
  .all();

const mathRows = rows.filter((row) => detectLearningDomainFromText(row.content) === 'math');
const audited = mathRows.map((row) => {
  const template = selectInteractiveTemplate([{ role: 'user', content: row.content }]);
  return {
    content: normalizePreview(row.content),
    createdAt: row.created_at,
    id: row.id,
    sessionId: row.session_id,
    teachingMode: row.teaching_mode,
    templateId: template?.id ?? null,
    theme: template ? null : guessTheme(row.content),
  };
});

const matchedTemplateCounts = audited.reduce((accumulator, row) => {
  if (!row.templateId) {
    return accumulator;
  }

  accumulator[row.templateId] = (accumulator[row.templateId] ?? 0) + 1;
  return accumulator;
}, {});

const unmatched = audited.filter((row) => !row.templateId);
const unmatchedThemeCounts = unmatched.reduce((accumulator, row) => {
  const theme = row.theme ?? '其他数学';
  accumulator[theme] = (accumulator[theme] ?? 0) + 1;
  return accumulator;
}, {});

const summary = {
  inspectedUserMessages: rows.length,
  matchedMathMessages: audited.filter((row) => row.templateId).length,
  mathMessages: audited.length,
  matchedTemplateCounts,
  matchRate: audited.length
    ? Number(
        (
          audited.filter((row) => row.templateId).length / audited.length
        ).toFixed(4),
      )
    : 0,
  unmatchedMathMessages: unmatched.length,
  unmatchedSamples: unmatched.slice(0, 30),
  unmatchedThemeCounts,
};

console.log(JSON.stringify(summary, null, 2));
