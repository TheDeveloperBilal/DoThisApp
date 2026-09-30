import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../constants/theme';
import { ActionCard } from '../components/ActionCard';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { updateActionStatus, incrementActionsUsed } from '../services/database';

export function HomeScreen() {
  const { state, dispatch } = useApp();
  const { user } = useAuth();
  const pendingActions = state.actions.filter((a) => a.status === 'pending');
  const completedActions = state.actions.filter(
    (a) => a.status === 'completed' || a.status === 'confirmed'
  );

  const handleConfirm = async (action: typeof state.actions[0]) => {
    const previousStatus = action.status;
    const previousCompletedAt = action.completedAt;

    dispatch({
      type: 'UPDATE_ACTION',
      payload: {
        id: action.id,
        updates: { status: 'confirmed', completedAt: new Date().toISOString() },
      },
    });
    dispatch({ type: 'INCREMENT_USAGE' });

    try {
      await updateActionStatus(action.id, 'confirmed');
      if (user) await incrementActionsUsed(user.id);
    } catch (error) {
      // The server write failed — roll back the optimistic update so the
      // UI never disagrees with the database.
      dispatch({
        type: 'UPDATE_ACTION',
        payload: {
          id: action.id,
          updates: { status: previousStatus, completedAt: previousCompletedAt },
        },
      });
      dispatch({ type: 'DECREMENT_USAGE' });
      // eslint-disable-next-line no-console
      console.error('Failed to confirm action', error);
      Alert.alert(
        'Could not save',
        'Please check your connection and try again.'
      );
    }
  };

  const handleDismiss = async (action: typeof state.actions[0]) => {
    const previousStatus = action.status;

    dispatch({
      type: 'UPDATE_ACTION',
      payload: { id: action.id, updates: { status: 'dismissed' } },
    });

    try {
      await updateActionStatus(action.id, 'dismissed');
    } catch (error) {
      dispatch({
        type: 'UPDATE_ACTION',
        payload: { id: action.id, updates: { status: previousStatus } },
      });
      // eslint-disable-next-line no-console
      console.error('Failed to dismiss action', error);
      Alert.alert(
        'Could not save',
        'Please check your connection and try again.'
      );
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} />
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>DoThis</Text>
          <Text style={styles.subtitle}>Your AI action inbox</Text>
        </View>
        <View style={styles.usageBadge}>
          <Ionicons name="flash" size={14} color={Colors.primary} />
          <Text style={styles.usageText}>
            {state.actionsUsed}/{state.maxFreeActions}
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.feed}
        contentContainerStyle={styles.feedContent}
        showsVerticalScrollIndicator={false}
      >
        {state.actions.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="camera-outline" size={48} color={Colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>No actions yet</Text>
            <Text style={styles.emptySubtitle}>
              Take a screenshot or share content to DoThis{'\n'}and watch the magic happen
            </Text>
            <View style={styles.emptyHints}>
              {[
                { icon: 'calendar-outline', text: 'Screenshots of events become calendar entries' },
                { icon: 'cart-outline', text: 'Product photos turn into wishlists' },
                { icon: 'location-outline', text: 'Restaurant posts become saved places' },
                { icon: 'receipt-outline', text: 'Bill photos create payment reminders' },
              ].map((hint, idx) => (
                <View key={idx} style={styles.hintRow}>
                  <Ionicons name={hint.icon as any} size={18} color={Colors.primaryLight} />
                  <Text style={styles.hintText}>{hint.text}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <>
            {pendingActions.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>
                  Pending Actions ({pendingActions.length})
                </Text>
                {pendingActions.map((action) => (
                  <ActionCard
                    key={action.id}
                    action={action}
                    onConfirm={handleConfirm}
                    onDismiss={handleDismiss}
                  />
                ))}
              </>
            )}

            {completedActions.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>
                  Completed ({completedActions.length})
                </Text>
                {completedActions.map((action) => (
                  <ActionCard key={action.id} action={action} compact />
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
  },
  greeting: {
    fontSize: FontSize.xxxl,
    fontWeight: FontWeight.heavy,
    color: Colors.text,
  },
  subtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  usageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary + '15',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    gap: 4,
  },
  usageText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  feed: {
    flex: 1,
  },
  feedContent: {
    paddingBottom: 100,
  },
  sectionTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxxl,
    paddingTop: Spacing.huge,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  emptyTitle: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.xxxl,
  },
  emptyHints: {
    width: '100%',
    gap: Spacing.lg,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  hintText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    flex: 1,
  },
});
