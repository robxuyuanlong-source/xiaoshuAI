export type StudentPracticeFocus = 'assessment' | 'recovery' | 'daily';

interface StudentPracticeHrefOptions {
  focus?: StudentPracticeFocus | null;
  source?: 'report' | 'review-plan' | null;
  topic?: string | null;
}

function normalizeValue(value: string | null | undefined) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export function normalizeStudentPracticeFocus(
  value: string | string[] | null | undefined,
) {
  const candidate = Array.isArray(value) ? value[0] : value;
  return candidate === 'assessment' || candidate === 'recovery' || candidate === 'daily'
    ? candidate
    : null;
}

export function buildStudentPracticeHref(
  options: StudentPracticeHrefOptions = {},
) {
  const params = new URLSearchParams();
  const normalizedFocus = normalizeValue(options.focus);
  const normalizedSource = normalizeValue(options.source);
  const normalizedTopic = normalizeValue(options.topic);

  if (normalizedFocus) {
    params.set('focus', normalizedFocus);
  }

  if (normalizedSource) {
    params.set('source', normalizedSource);
  }

  if (normalizedTopic) {
    params.set('topic', normalizedTopic);
  }

  const query = params.toString();
  return query ? `/student/practice?${query}` : '/student/practice';
}
