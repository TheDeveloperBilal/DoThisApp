import { supabase } from './supabase';
import { DoThisAction, AIAnalysisResult, Collection } from '../types';
import * as FileSystem from 'expo-file-system';
import { decode } from 'base64-arraybuffer';

export async function uploadScreenshot(userId: string, imageUri: string): Promise<string | null> {
  try {
    const base64 = await FileSystem.readAsStringAsync(imageUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const fileName = `${userId}/${Date.now()}.jpg`;

    const { error } = await supabase.storage
      .from('screenshots')
      .upload(fileName, decode(base64), {
        contentType: 'image/jpeg',
        upsert: false,
      });

    if (error) throw error;

    const { data } = supabase.storage
      .from('screenshots')
      .getPublicUrl(fileName);

    return data.publicUrl;
  } catch {
    return null;
  }
}

export async function saveAction(
  userId: string,
  analysis: AIAnalysisResult,
  imageUrl?: string | null,
  textInput?: string
): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from('actions')
      .insert({
        user_id: userId,
        image_url: imageUrl,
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
  } catch {
    return null;
  }
}

export async function updateActionStatus(
  actionId: string,
  status: 'confirmed' | 'completed' | 'dismissed'
): Promise<boolean> {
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
    return true;
  } catch {
    return false;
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

    return (data || []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      imageUri: row.image_url,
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
    }));
  } catch {
    return [];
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
  } catch {
    return [];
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
  } catch {
    return null;
  }
}

export async function incrementActionsUsed(userId: string): Promise<boolean> {
  try {
    const { error } = await supabase.rpc('increment_actions_used', {
      user_id_input: userId,
    });

    if (error) {
      const profile = await fetchProfile(userId);
      if (profile) {
        await supabase
          .from('profiles')
          .update({ actions_used: (profile.actions_used || 0) + 1 })
          .eq('id', userId);
      }
    }
    return true;
  } catch {
    return false;
  }
}

export async function markOnboardingComplete(userId: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('profiles')
      .update({ onboarding_complete: true })
      .eq('id', userId);

    if (error) throw error;
    return true;
  } catch {
    return false;
  }
}
