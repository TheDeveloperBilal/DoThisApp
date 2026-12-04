export type ContentType =
  | 'event'
  | 'message'
  | 'product'
  | 'place'
  | 'bill'
  | 'travel'
  | 'note'
  | 'recipe'
  | 'job'
  | 'general';

export type ActionType =
  | 'create_reminder'
  | 'create_event'
  | 'save_place'
  | 'save_product'
  | 'save_bill'
  | 'create_task'
  | 'summarize'
  | 'save_recipe'
  | 'create_itinerary'
  | 'save_note'
  | 'ask_user';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export type ActionStatus = 'pending' | 'confirmed' | 'completed' | 'dismissed';

export interface ExtractedEntity {
  key: string;
  value: string;
  icon?: string;
}

export interface AIAnalysisResult {
  intent: ContentType;
  confidence: ConfidenceLevel;
  confidenceScore: number;
  extractedEntities: ExtractedEntity[];
  recommendedAction: ActionType;
  alternativeActions?: ActionType[];
  summary: string;
  title: string;
  collectionType?: string;
}

export interface DoThisAction {
  id: string;
  userId?: string;
  imageUri?: string;
  textInput?: string;
  analysis: AIAnalysisResult;
  status: ActionStatus;
  createdAt: string;
  completedAt?: string;
  collectionId?: string;
}

export interface Collection {
  id: string;
  name: string;
  icon: string;
  color: string;
  count: number;
  type: string;
}

export const ACTION_LABELS: Record<ActionType, string> = {
  create_reminder: 'Set Reminder',
  create_event: 'Add to Calendar',
  save_place: 'Save Place',
  save_product: 'Save to Wishlist',
  save_bill: 'Track Bill',
  create_task: 'Create Task',
  summarize: 'Summarize & Save',
  save_recipe: 'Save Recipe',
  create_itinerary: 'Add to Trip',
  save_note: 'Save Note',
  ask_user: 'What would you like to do?',
};

export const ACTION_ICONS: Record<ActionType, string> = {
  create_reminder: 'notifications-outline',
  create_event: 'calendar-outline',
  save_place: 'location-outline',
  save_product: 'cart-outline',
  save_bill: 'receipt-outline',
  create_task: 'checkbox-outline',
  summarize: 'document-text-outline',
  save_recipe: 'restaurant-outline',
  create_itinerary: 'airplane-outline',
  save_note: 'create-outline',
  ask_user: 'help-circle-outline',
};

export const CONTENT_TYPE_COLORS: Record<ContentType, string> = {
  event: '#4F46E5',
  message: '#0D9488',
  product: '#DB2777',
  place: '#059669',
  bill: '#D97706',
  travel: '#0284C7',
  note: '#7C3AED',
  recipe: '#EA580C',
  job: '#475569',
  general: '#64748B',
};
