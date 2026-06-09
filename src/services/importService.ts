import mammoth from 'mammoth';
import { parseResumeWithAI } from './groqService';
import { ResumeData } from '../types';

const MAX_DOCX_BYTES = 5 * 1024 * 1024;
const MAX_TEXT_CHARS = 18000;

const isDocx = (file: File) => {
  const name = file.name.toLowerCase();
  return name.endsWith('.docx') || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
};

export const extractTextFromDocx = async (file: File): Promise<string> => {
  if (!isDocx(file)) {
    throw new Error('Please upload a .docx resume file.');
  }

  if (file.size > MAX_DOCX_BYTES) {
    throw new Error('Resume upload is limited to 5 MB for the free launch.');
  }

  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value.replace(/\0/g, '').trim();
};

export const importResumeFromDocx = async (file: File): Promise<ResumeData> => {
  const rawText = await extractTextFromDocx(file);
  if (!rawText || rawText.trim().length < 50) {
    throw new Error("The document seems to be empty or too short for analysis.");
  }

  return await parseResumeWithAI(rawText.slice(0, MAX_TEXT_CHARS));
};
