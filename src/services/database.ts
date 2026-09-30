import { supabase } from './supabase';
import { DoThisAction, AIAnalysisResult, Collection } from '../types';
import * as FileSystem from 'expo-file-system';
import { decode } from 'base64-arraybuffer';

const SCREENSHOTS_BUCKET = 'screenshots';
// Signed screenshot URLs are valid for 7 days. A fresh one is generated
// every time actions are fetched, so expiry is handled transparently.
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 7;

/**
 * Every function in this module throws on failure instead of silently
 * returning null/empty. Callers decide how to degrade (alert, retry,
 * rollback) — but a failed write must never look like a success.
 */
function toError(context: string, error: unknown): Error {
  const detail = error instanceof Error ? error.message : JSON.stringify(error);
  return new Error(`${context} failed: ${detail}`);
}

function logError(context: string, error: unknown): void {
  // eslint-disable-next-line no-console
  console.error(toError(context, error));
}

/**
 * Uploads a screenshot to private storage.
 *
 * Returns the storage path (e.g. "<userId>/1720000000000.jpg") — not a URL.
 * The path is what gets stored in the actions table so that viewable
 * signed URLs can be generated on demand (the bucket is private, so plain
 * public URLs would not render).
 */
export async function uploadScreenshot(userId: string, imageUri: string): Promise<string> {
  try {
    const base64 = await FileSystem.readAsStringAsync(imageUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const fileName = `${userId}/${Date.now()}.jpg`;

    const { error } = await supabase.storage
      .from(SCREENSHOTS_BUCKET)
      .upload(fileName, decode(base64), {
        contentType: 'image/jpeg',
        upsert: false,
      });

    if (error) throw error;
    return fileName;
  } catch (error) {
    throw toError('uploadScreenshot', error);
  }
}

/**
 * Turns a stored image reference into a viewable URL.
 *
 * Storage paths get a fresh signed URL (the bucket is private).
 * Rows that already hold a full https URL (written before this fix)
 * are returned as-is for backwards compatibility.
 */
export async function resolveImageUrl(
  stored: string | null | undefined
): Promise<string | null> {
  if (!stored) return null;
  if (/^https?:\/\//i.test(stored)) return stored;

  try {
    const { data, error } = await supabase.storage
      .from(SCREENSHOTS_BUCKET)
      .createSignedUrl(stored, SIGNED_URL_TTL_SECONDS);

    if (error) throw error;
    return data.signedUrl;
  } catch (error) {
    logError('resolveImageUrl', error);
    return null;
  }
}

export async function saveAction(
  userId: string,
  analysis: AIAnalysisResult,
  imagePath?: string | null,
  textInput?: string
): Promise<string> {
  try {
    const { data, error } = await supabase
      .from('actions')
      .insert({
        user_id: userId,
        image_url: imagePath,
        text_input: textInput,
        intent: analysis.intent,
        confidence: analysis.confidence,
        confidence_score: analysis.confidenceScore,
        recommended_action: analysis.recommendedAction,
        alternative_actions: analysis.alternativeActions || [],
        extracted_entities: analysis.extractedEntities,
        summary: analysis.summary,
        title: analysis.title,
        collection_type: analysis.collectionType,
        status: 'pending',
      })
      .select('id')
      .single();

    if (error) throw error;
    return data.id;
  } catch (error) {
    throw toError('saveAction', error);
  }
}

export async function updateActionStatus(
  actionId: string,
  status: 'confirmed' | 'completed' | 'dismissed'
): Promise<void> {
  try {
    const updates: Record<string, unknown> = { status };
    if (status === 'confirmed' || status === 'completed') {
      updates.completed_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from('actions')
      .update(updates)
      .eq('id', actionId);

    if (error) throw error;
  } catch (error) {
    throw toError('updateActionStatus', error);
  }
}

export async function fetchActions(userId: string): Promise<DoThisAction[]> {
  try {
    const { data, error } = await supabase
      .from('actions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;

    return await Promise.all(
      (data || []).map(async (row) => ({
        id: row.id,
        userId: row.user_id,
        imageUri: (await resolveImageUrl(row.image_url)) ?? undefined,
        textInput: row.text_input,
        analysis: {
          intent: row.intent,
          confidence: row.confidence,
          confidenceScore: row.confidence_score,
          extractedEntities: row.extracted_entities,
          recommendedAction: row.recommended_action,
          alternativeActions: row.alternative_actions,
          summary: row.summary,
          title: row.title,
          collectionType: row.collection_type,
        },
        status: row.status,
        createdAt: row.created_at,
        completedAt: row.completed_at,
      }))
    );
  } catch (error) {
    throw toError('fetchActions', error);
  }
}

export async function fetchCollections(userId: string): Promise<Collection[]> {
  try {
    const { data, error } = await supabase
      .from('collections')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (error) throw error;

    return (data || []).map((row) => ({
      id: row.id,
      name: row.name,
      icon: row.icon,
      color: row.color,
      count: 0,
      type: row.type,
    }));
  } catch (error) {
    throw toError('fetchCollections', error);
  }
}

export async function fetchProfile(userId: string) {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    throw toError('fetchProfile', error);
  }
}

export async function incrementActionsUsed(userId: string): Promise<void> {
  try {
    const { error } = await supabase.rpc('increment_actions_used', {
      user_id_input: userId,
    });

    if (error) {
      // Fallback for projects where the RPC hasn't been deployed yet.
      // Note: this read-modify-write is not atomic; prefer the RPC.
      const profile = await fetchProfile(userId);
      if (!profile) throw new Error('profile not found');
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ actions_used: (profile.actions_used || 0) + 1 })
        .eq('id', userId);
      if (updateError) throw updateError;
    }
  } catch (error) {
    throw toError('incrementActionsUsed', error);
  }
}

export async function markOnboardingComplete(userId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('profiles')
      .update({ onboarding_complete: true })
      .eq('id', userId);

    if (error) throw error;
  } catch (error) {
    throw toError('markOnboardingComplete', error);
  }
}
