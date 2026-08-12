interface StudentPracticeProgressPayload {
  error?: string;
  progress?: {
    state: unknown;
    storageKeySuffix: string;
    updatedAt: number;
    userId: string;
  } | null;
}

async function parseStudentPracticeProgressResponse(response: Response) {
  const payload = (await response.json()) as StudentPracticeProgressPayload;
  if (!response.ok) {
    throw new Error(payload.error || '学生练习进度请求失败。');
  }

  return payload;
}

export async function fetchStudentPracticeProgress(storageKeySuffix: string) {
  const response = await fetch(
    `/api/student-practice-progress?suffix=${encodeURIComponent(storageKeySuffix)}`,
    { method: 'GET' },
  );
  const payload = await parseStudentPracticeProgressResponse(response);
  return payload.progress ?? null;
}

export async function saveStudentPracticeProgress(
  storageKeySuffix: string,
  state: unknown,
) {
  const response = await fetch('/api/student-practice-progress', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      state,
      storageKeySuffix,
    }),
  });
  const payload = await parseStudentPracticeProgressResponse(response);
  return payload.progress ?? null;
}
