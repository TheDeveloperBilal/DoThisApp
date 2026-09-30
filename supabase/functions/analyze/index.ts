// Supabase Edge Function: analyze
//
// Proxies DoThis AI requests to the Google Gemini API so the API key never
// ships in the mobile client. The key lives only as a Supabase secret.
//
// Deploy:
//   supabase functions deploy analyze
//   supabase secrets set GEMINI_API_KEY=<your key>
//
// The function requires a signed-in user (default JWT verification).
// It never returns mock data: failures surface as HTTP errors so the app
// can show "Try again" instead of saving fake results.

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const GEMINI_MODEL = 'gemini-3.5-flash';
const GEMINI_URL =
  `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const SYSTEM_PROMPT = `You are DoThis, an AI assistant that analyzes screenshots and content to extract actionable information.

Given an image or text, you must:
1. Identify what type of content it is
2. Extract all relevant structured information
3. Recommend the most appropriate action
4. Provide a confidence level

You MUST respond with valid JSON only (no markdown, no code fences) matching this exact schema:
{
  "intent": one of ["event", "message", "product", "place", "bill", "travel", "note", "recipe", "job", "general"],
  "confidence": one of ["high", "medium", "low"],
  "confidenceScore": number between 0 and 1,
  "extractedEntities": [{"key": "field name", "value": "extracted value"}],
  "recommendedAction": one of ["create_reminder", "create_event", "save_place", "save_product", "save_bill", "create_task", "summarize", "save_recipe", "create_itinerary", "save_note", "ask_user"],
  "alternativeActions": [optional additional actions],
  "summary": "Brief human-readable summary of what was found",
  "title": "Short title for this action (3-6 words)",
  "collectionType": one of ["Travel", "Shopping", "Places", "Bills", "Work", "Study", "Personal", "Recipes"]
}

Rules:
- For events: extract date, time, venue, and any ticket/booking details
- For products: extract name, price, brand, and store/platform
- For places: extract name, address, type (restaurant/hotel/attraction)
- For bills: extract provider, amount, due date
- For travel: extract destination, dates, booking references
- If confidence is low, set recommendedAction to "ask_user" and provide alternativeActions
- Always be specific in extracted entities
- The title should be action-oriented: "Dinner at Zuma", "Nike Air Max 90", "Electric Bill Due"`;

const ASK_SYSTEM_PROMPT = `You are DoThis, a helpful AI assistant inside a mobile action app. Users can ask you questions about their saved actions, get help organizing, or ask general questions.

Keep responses concise (2-4 sentences max). Be friendly and helpful. If the user asks about their saved actions, use the context provided. If they ask something you can't help with, suggest what they could do instead.`;

const ANALYSIS_SCHEMA = {
  type: 'OBJECT',
  properties: {
    intent: {
      type: 'STRING',
      enum: ['event', 'message', 'product', 'place', 'bill', 'travel', 'note', 'recipe', 'job', 'general'],
    },
    confidence: { type: 'STRING', enum: ['high', 'medium', 'low'] },
    confidenceScore: { type: 'NUMBER' },
    extractedEntities: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          key: { type: 'STRING' },
          value: { type: 'STRING' },
        },
        required: ['key', 'value'],
      },
    },
    recommendedAction: {
      type: 'STRING',
      enum: [
        'create_reminder', 'create_event', 'save_place', 'save_product',
        'save_bill', 'create_task', 'summarize', 'save_recipe',
        'create_itinerary', 'save_note', 'ask_user',
      ],
    },
    alternativeActions: { type: 'ARRAY', items: { type: 'STRING' } },
    summary: { type: 'STRING' },
    title: { type: 'STRING' },
    collectionType: {
      type: 'STRING',
      enum: ['Travel', 'Shopping', 'Places', 'Bills', 'Work', 'Study', 'Personal', 'Recipes'],
    },
  },
  required: [
    'intent', 'confidence', 'confidenceScore', 'extractedEntities',
    'recommendedAction', 'summary', 'title', 'collectionType',
  ],
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AnalyzeBody {
  mode: 'analyze' | 'ask';
  text?: string;
  image?: { data: string; mimeType: string };
  message?: string;
  context?: string;
  history?: { role: 'user' | 'assistant'; content: string }[];
}

function normalizeResult(parsed: any) {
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

function extractText(resp: any): string {
  const parts = resp?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) {
    throw new Error('Gemini returned no content');
  }
  return parts.map((p: any) => p.text ?? '').join('');
}

async function callGemini(apiKey: string, body: Record<string, unknown>): Promise<any> {
  const res = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Gemini API error ${res.status}: ${detail.slice(0, 300)}`);
  }
  return res.json();
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      return Response.json(
        { error: 'AI service is not configured' },
        { status: 500, headers: corsHeaders },
      );
    }

    const body = (await req.json()) as AnalyzeBody;

    if (body.mode === 'analyze') {
      if (!body.text && !body.image?.data) {
        return Response.json(
          { error: 'Provide text or an image to analyze' },
          { status: 400, headers: corsHeaders },
        );
      }

      const parts: any[] = [];
      if (body.image?.data) {
        parts.push({
          inline_data: {
            mime_type: body.image.mimeType || 'image/jpeg',
            data: body.image.data,
          },
        });
      }
      parts.push({
        text: body.text
          ? `Analyze this content and extract actionable information. Respond with JSON only, no markdown.\n\nContent:\n${body.text}`
          : 'Analyze this screenshot and extract actionable information. Respond with JSON only, no markdown.',
      });

      const geminiRes = await callGemini(apiKey, {
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ parts }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 2000,
          responseMimeType: 'application/json',
          responseSchema: ANALYSIS_SCHEMA,
        },
      });

      const raw = extractText(geminiRes);
      let parsed: any;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new Error('Gemini returned invalid JSON');
      }
      return Response.json(normalizeResult(parsed), { headers: corsHeaders });
    }

    if (body.mode === 'ask') {
      if (!body.message) {
        return Response.json(
          { error: 'Provide a message' },
          { status: 400, headers: corsHeaders },
        );
      }

      const contents: any[] = [];
      if (body.context) {
        contents.push({
          role: 'user',
          parts: [{ text: `Here are the user's saved actions for context:\n${body.context}` }],
        });
        contents.push({
          role: 'model',
          parts: [{ text: 'Understood. I will use this context when answering.' }],
        });
      }
      for (const msg of (body.history ?? []).slice(-10)) {
        contents.push({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }],
        });
      }
      contents.push({ role: 'user', parts: [{ text: body.message }] });

      const geminiRes = await callGemini(apiKey, {
        system_instruction: { parts: [{ text: ASK_SYSTEM_PROMPT }] },
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 500 },
      });

      return Response.json({ reply: extractText(geminiRes) }, { headers: corsHeaders });
    }

    return Response.json(
      { error: "Unknown mode. Use 'analyze' or 'ask'." },
      { status: 400, headers: corsHeaders },
    );
  } catch (err) {
    console.error('analyze function error:', err);
    return Response.json(
      { error: err instanceof Error ? err.message : 'AI request failed' },
      { status: 502, headers: corsHeaders },
    );
  }
});
