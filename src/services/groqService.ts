import { auth } from '../firebase';
import { ResumeData, AIAnalysis } from '../types';

async function postAI<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = await auth.currentUser?.getIdToken().catch(() => null);

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(path, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  let payload: any = null;
  try {
    payload = await response.json();
  } catch {
    // Keep the thrown message below clear if the server returned non-JSON.
  }

  if (!response.ok) {
    throw new Error(payload?.error || `AI request failed with status ${response.status}.`);
  }

  return payload.data as T;
}

export const analyzeResume = async (resumeData: ResumeData, jobDescription?: string): Promise<AIAnalysis> => {
  return postAI<AIAnalysis>('/api/ai/analyze-resume', { resumeData, jobDescription });
};

export const suggestImprovements = async (section: string, content: any): Promise<string[]> => {
  return postAI<string[]>('/api/ai/suggest-improvements', { section, content });
};

export const parseResumeWithAI = async (rawText: string): Promise<ResumeData> => {
  return postAI<ResumeData>('/api/ai/parse-resume', { rawText });
};
