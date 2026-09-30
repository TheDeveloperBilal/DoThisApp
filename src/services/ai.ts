import * as FileSystem from 'expo-file-system';
import { supabase } from './supabase';
import { AIAnalysisResult } from '../types';

// All AI calls go through the Supabase Edge Function "analyze", which holds
// the Gemini API key server-side. No AI credentials live in this client.
const FUNCTION_NAME = 'analyze';

function normalizeResult(parsed: any): AIAnalysisResult {
  let score = parsed.confidenceScore ?? 0.5;
  if (score > 1) score = score / 100;
  return {
    intent: parsed.intent ?? 'general',
    confidence: parsed.confidence ?? 'medium',
    confidenceScore: score,
    extractedEntities: parsed.extractedEntities ?? [],
    recommendedAction: parsed.recommendedAction ?? 'ask_user',
    alternativeActions: parsed.alternativeActions ?? [],
    summary: parsed.summary ?? '',
    title: parsed.title ?? 'New Action',
    collectionType: parsed.collectionType ?? 'Personal',
  };
}

async function invokeAI(body: Record<string, unknown>): Promise<any> {
  const { data, error } = await supabase.functions.invoke(FUNCTION_NAME, { body });
  if (error) {
    throw new Error(`AI request failed: ${error.message}`);
  }
  return data;
}

export async function analyzeImage(imageUri: string): Promise<AIAnalysisResult> {
  const base64 = await FileSystem.readAsStringAsync(imageUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const data = await invokeAI({
    mode: 'analyze',
    image: { data: base64, mimeType: 'image/jpeg' },
  });
  return normalizeResult(data);
}

export async function analyzeText(text: string): Promise<AIAnalysisResult> {
  const data = await invokeAI({ mode: 'analyze', text });
  return normalizeResult(data);
}

export async function askAI(
  userMessage: string,
  actionsContext: string,
  chatHistory: { role: 'user' | 'assistant'; content: string }[] = []
): Promise<string> {
  const data = await invokeAI({
    mode: 'ask',
    message: userMessage,
    context: actionsContext,
    history: chatHistory,
  });
  return data?.reply ?? "Sorry, I couldn't generate a response.";
}
