import * as FileSystem from 'expo-file-system';
import Constants from 'expo-constants';
import { AIAnalysisResult } from '../types';

const OPENROUTER_API_KEY = Constants.expoConfig?.extra?.openrouterApiKey ?? '';
const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1/chat/completions';
const TEXT_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b';
const VISION_MODEL = 'google/gemini-2.5-flash';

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

function parseJsonResponse(raw: string): any {
  const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  return JSON.parse(cleaned);
}

export async function analyzeImage(imageUri: string): Promise<AIAnalysisResult> {
  const base64 = await FileSystem.readAsStringAsync(imageUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const response = await fetch(OPENROUTER_BASE_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://dothis.app',
      'X-Title': 'DoThis',
    },
    body: JSON.stringify({
      model: VISION_MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: `data:image/jpeg;base64,${base64}`,
              },
            },
            {
              type: 'text',
              text: 'Analyze this screenshot and extract actionable information. Respond with JSON only, no markdown.',
            },
          ],
        },
      ],
      temperature: 0.1,
      max_tokens: 2000,
    }),
  });

  if (!response.ok) {
    throw new Error(`AI analysis failed: ${response.status}`);
  }

  const data = await response.json();
  const raw = data.choices[0].message.content;
  return normalizeResult(parseJsonResponse(raw));
}

export async function analyzeText(text: string): Promise<AIAnalysisResult> {
  const response = await fetch(OPENROUTER_BASE_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://dothis.app',
      'X-Title': 'DoThis',
    },
    body: JSON.stringify({
      model: TEXT_MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Analyze this content and extract actionable information. Respond with JSON only, no markdown.\n\nContent:\n${text}`,
        },
      ],
      temperature: 0.1,
      max_tokens: 2000,
    }),
  });

  if (!response.ok) {
    throw new Error(`AI analysis failed: ${response.status}`);
  }

  const data = await response.json();
  const raw = data.choices[0].message.content;
  return normalizeResult(parseJsonResponse(raw));
}

export async function askAI(
  userMessage: string,
  actionsContext: string,
  chatHistory: { role: 'user' | 'assistant'; content: string }[] = []
): Promise<string> {
  const contextMessage = actionsContext
    ? `Here are the user's saved actions for context:\n${actionsContext}\n\n`
    : '';

  const messages: { role: string; content: string }[] = [
    { role: 'system', content: ASK_SYSTEM_PROMPT },
  ];

  if (contextMessage) {
    messages.push({ role: 'system', content: contextMessage });
  }

  for (const msg of chatHistory.slice(-10)) {
    messages.push({ role: msg.role, content: msg.content });
  }

  messages.push({ role: 'user', content: userMessage });

  const response = await fetch(OPENROUTER_BASE_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://dothis.app',
      'X-Title': 'DoThis',
    },
    body: JSON.stringify({
      model: TEXT_MODEL,
      messages,
      temperature: 0.7,
      max_tokens: 500,
    }),
  });

  if (!response.ok) {
    throw new Error(`Ask AI failed: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content ?? 'Sorry, I couldn\'t generate a response.';
}

export function getMockAnalysis(type: 'event' | 'product' | 'place' | 'bill' | 'general' = 'event'): AIAnalysisResult {
  const mocks: Record<string, AIAnalysisResult> = {
    event: {
      intent: 'event',
      confidence: 'high',
      confidenceScore: 0.95,
      extractedEntities: [
        { key: 'Event', value: 'Dinner' },
        { key: 'Date', value: 'Tomorrow' },
        { key: 'Time', value: '8:00 PM' },
        { key: 'Place', value: 'Zuma Restaurant' },
        { key: 'Party Size', value: '4 people' },
      ],
      recommendedAction: 'create_event',
      alternativeActions: ['create_reminder'],
      summary: 'Dinner reservation tomorrow at 8 PM at Zuma Restaurant for 4 people',
      title: 'Dinner at Zuma',
      collectionType: 'Personal',
    },
    product: {
      intent: 'product',
      confidence: 'high',
      confidenceScore: 0.92,
      extractedEntities: [
        { key: 'Product', value: 'Nike Air Max 90' },
        { key: 'Price', value: '$129.99' },
        { key: 'Brand', value: 'Nike' },
        { key: 'Store', value: 'Nike.com' },
        { key: 'Color', value: 'White/Black' },
      ],
      recommendedAction: 'save_product',
      alternativeActions: ['create_reminder'],
      summary: 'Nike Air Max 90 in White/Black for $129.99 on Nike.com',
      title: 'Nike Air Max 90',
      collectionType: 'Shopping',
    },
    place: {
      intent: 'place',
      confidence: 'high',
      confidenceScore: 0.88,
      extractedEntities: [
        { key: 'Place', value: 'Nobu Malibu' },
        { key: 'Type', value: 'Restaurant' },
        { key: 'Cuisine', value: 'Japanese' },
        { key: 'Rating', value: '4.5 stars' },
        { key: 'Location', value: 'Malibu, CA' },
      ],
      recommendedAction: 'save_place',
      alternativeActions: ['create_event', 'create_reminder'],
      summary: 'Nobu Malibu - Japanese restaurant rated 4.5 stars in Malibu, CA',
      title: 'Nobu Malibu',
      collectionType: 'Places',
    },
    bill: {
      intent: 'bill',
      confidence: 'high',
      confidenceScore: 0.94,
      extractedEntities: [
        { key: 'Provider', value: 'Electric Company' },
        { key: 'Amount', value: '$142.50' },
        { key: 'Due Date', value: 'Oct 15, 2026' },
        { key: 'Account', value: '****4521' },
      ],
      recommendedAction: 'save_bill',
      alternativeActions: ['create_reminder'],
      summary: 'Electric bill of $142.50 due October 15, 2026',
      title: 'Electric Bill Due',
      collectionType: 'Bills',
    },
    general: {
      intent: 'general',
      confidence: 'medium',
      confidenceScore: 0.6,
      extractedEntities: [
        { key: 'Content', value: 'Article about productivity tips' },
        { key: 'Source', value: 'Medium.com' },
      ],
      recommendedAction: 'ask_user',
      alternativeActions: ['summarize', 'save_note', 'create_task'],
      summary: 'Article about productivity tips from Medium.com',
      title: 'Productivity Tips',
      collectionType: 'Personal',
    },
  };

  return mocks[type];
}
