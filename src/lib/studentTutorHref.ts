interface StudentTutorHrefOptions {
  launch?: 'current-stage' | 'diagnose' | 'review-goal' | 'weak-point';
  sessionId?: string | null;
  topic?: string | null;
}

function normalizeValue(value: string | null | undefined) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export function buildStudentTutorHref(options: StudentTutorHrefOptions = {}) {
  const params = new URLSearchParams();
  const normalizedLaunch = normalizeValue(options.launch);
  const normalizedSessionId = normalizeValue(options.sessionId);
  const normalizedTopic = normalizeValue(options.topic);

  if (normalizedLaunch) {
    params.set('launch', normalizedLaunch);
  }

  if (normalizedSessionId) {
    params.set('session', normalizedSessionId);
  }

  if (normalizedTopic) {
    params.set('topic', normalizedTopic);
  }

  const query = params.toString();
  return query ? `/student/tutor/learn?${query}` : '/student/tutor';
}
