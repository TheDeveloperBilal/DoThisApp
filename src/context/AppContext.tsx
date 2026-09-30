import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { DoThisAction, Collection } from '../types';
import { useAuth } from './AuthContext';
import { fetchActions, fetchCollections, fetchProfile } from '../services/database';

interface AppState {
  actions: DoThisAction[];
  collections: Collection[];
  actionsUsed: number;
  maxFreeActions: number;
  isAnalyzing: boolean;
  isPro: boolean;
  isLoaded: boolean;
}

type AppAction =
  | { type: 'ADD_ACTION'; payload: DoThisAction }
  | { type: 'UPDATE_ACTION'; payload: { id: string; updates: Partial<DoThisAction> } }
  | { type: 'SET_ANALYZING'; payload: boolean }
  | { type: 'INCREMENT_USAGE' }
  | { type: 'DECREMENT_USAGE' }
  | { type: 'SET_PRO'; payload: boolean }
  | { type: 'LOAD_DATA'; payload: { actions: DoThisAction[]; collections: Collection[]; actionsUsed: number; isPro: boolean; maxActions: number } }
  | { type: 'SET_ACTIONS'; payload: DoThisAction[] };

const defaultCollections: Collection[] = [
  { id: '1', name: 'Travel', icon: 'airplane', color: '#74B9FF', count: 0, type: 'travel' },
  { id: '2', name: 'Shopping', icon: 'cart', color: '#FD79A8', count: 0, type: 'shopping' },
  { id: '3', name: 'Places', icon: 'location', color: '#00B894', count: 0, type: 'places' },
  { id: '4', name: 'Bills', icon: 'receipt', color: '#FDCB6E', count: 0, type: 'bills' },
  { id: '5', name: 'Work', icon: 'briefcase', color: '#6C5CE7', count: 0, type: 'work' },
  { id: '6', name: 'Study', icon: 'school', color: '#A29BFE', count: 0, type: 'study' },
  { id: '7', name: 'Personal', icon: 'person', color: '#00CEC9', count: 0, type: 'personal' },
  { id: '8', name: 'Recipes', icon: 'restaurant', color: '#E17055', count: 0, type: 'recipes' },
];

const initialState: AppState = {
  actions: [],
  collections: defaultCollections,
  actionsUsed: 0,
  maxFreeActions: 10,
  isAnalyzing: false,
  isPro: false,
  isLoaded: false,
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'ADD_ACTION':
      return { ...state, actions: [action.payload, ...state.actions] };
    case 'UPDATE_ACTION':
      return {
        ...state,
        actions: state.actions.map((a) =>
          a.id === action.payload.id ? { ...a, ...action.payload.updates } : a
        ),
      };
    case 'SET_ANALYZING':
      return { ...state, isAnalyzing: action.payload };
    case 'INCREMENT_USAGE':
      return { ...state, actionsUsed: state.actionsUsed + 1 };
    case 'DECREMENT_USAGE':
      return { ...state, actionsUsed: Math.max(0, state.actionsUsed - 1) };
    case 'SET_PRO':
      return { ...state, isPro: action.payload };
    case 'LOAD_DATA':
      return {
        ...state,
        actions: action.payload.actions,
        collections: action.payload.collections.length > 0 ? action.payload.collections : defaultCollections,
        actionsUsed: action.payload.actionsUsed,
        isPro: action.payload.isPro,
        maxFreeActions: action.payload.maxActions,
        isLoaded: true,
      };
    case 'SET_ACTIONS':
      return { ...state, actions: action.payload };
    default:
      return state;
  }
}

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}>({ state: initialState, dispatch: () => null });

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      loadUserData(user.id);
    }
  }, [user]);

  async function loadUserData(userId: string) {
    try {
      const [actions, collections, profile] = await Promise.all([
        fetchActions(userId),
        fetchCollections(userId),
        fetchProfile(userId),
      ]);

      dispatch({
        type: 'LOAD_DATA',
        payload: {
          actions,
          collections,
          actionsUsed: profile?.actions_used ?? 0,
          isPro: profile?.plan !== 'free',
          maxActions: profile?.max_actions ?? 10,
        },
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Failed to load user data', error);
      // Keep the app usable with an empty state rather than hanging.
      dispatch({
        type: 'LOAD_DATA',
        payload: {
          actions: [],
          collections: [],
          actionsUsed: 0,
          isPro: false,
          maxActions: 10,
        },
      });
    }
  }

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
