import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../constants/theme';
import {
  DoThisAction,
  ACTION_LABELS,
  ACTION_ICONS,
  CONTENT_TYPE_COLORS,
} from '../types';

const { width } = Dimensions.get('window');

interface ActionCardProps {
  action: DoThisAction;
  onConfirm?: (action: DoThisAction) => void;
  onDismiss?: (action: DoThisAction) => void;
  onAlternativeAction?: (action: DoThisAction, actionType: string) => void;
  compact?: boolean;
}

export function ActionCard({
  action,
  onConfirm,
  onDismiss,
  onAlternativeAction,
  compact = false,
}: ActionCardProps) {
  const { analysis, imageUri, status } = action;
  const intentColor = CONTENT_TYPE_COLORS[analysis.intent];
  const isCompleted = status === 'completed' || status === 'confirmed';
  const isPending = status === 'pending';

  const confidenceBadge = {
    high: { label: 'High confidence', color: Colors.success },
    medium: { label: 'Medium confidence', color: Colors.warning },
    low: { label: 'Low confidence', color: Colors.error },
  }[analysis.confidence];

  if (compact) {
    return (
      <TouchableOpacity
        style={[styles.compactCard, isCompleted && styles.completedCard]}
        activeOpacity={0.7}
      >
        <View style={[styles.intentStrip, { backgroundColor: intentColor }]} />
        {imageUri && (
          <Image source={{ uri: imageUri }} style={styles.compactImage} />
        )}
        <View style={styles.compactContent}>
          <Text style={styles.compactTitle} numberOfLines={1}>
            {analysis.title}
          </Text>
          <Text style={styles.compactSummary} numberOfLines={1}>
            {analysis.summary}
          </Text>
        </View>
        <View style={styles.compactRight}>
          {isCompleted ? (
            <Ionicons name="checkmark-circle" size={22} color={Colors.success} />
          ) : (
            <Ionicons
              name={ACTION_ICONS[analysis.recommendedAction] as any}
              size={20}
              color={intentColor}
            />
          )}
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.card}>
      <View style={[styles.cardHeader, { borderLeftColor: intentColor }]}>
        <View style={styles.headerLeft}>
          <View style={[styles.intentBadge, { backgroundColor: intentColor + '20' }]}>
            <Ionicons
              name={ACTION_ICONS[analysis.recommendedAction] as any}
              size={18}
              color={intentColor}
            />
            <Text style={[styles.intentLabel, { color: intentColor }]}>
              {ACTION_LABELS[analysis.recommendedAction]}
            </Text>
          </View>
        </View>
        <View style={[styles.confidenceBadge, { backgroundColor: confidenceBadge.color + '20' }]}>
          <View style={[styles.confidenceDot, { backgroundColor: confidenceBadge.color }]} />
          <Text style={[styles.confidenceText, { color: confidenceBadge.color }]}>
            {Math.round(analysis.confidenceScore * 100)}%
          </Text>
        </View>
      </View>

      {imageUri && (
        <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
      )}

      <View style={styles.cardBody}>
        <Text style={styles.title}>{analysis.title}</Text>
        <Text style={styles.summary}>{analysis.summary}</Text>

        <View style={styles.entitiesContainer}>
          {analysis.extractedEntities.slice(0, 4).map((entity, index) => (
            <View key={index} style={styles.entityRow}>
              <Text style={styles.entityKey}>{entity.key}</Text>
              <Text style={styles.entityValue}>{entity.value}</Text>
            </View>
          ))}
        </View>
      </View>

      {isPending && (
        <View style={styles.cardActions}>
          {analysis.confidence === 'low' && analysis.alternativeActions ? (
            <View style={styles.alternativeActions}>
              <Text style={styles.alternativeLabel}>What would you like to do?</Text>
              <View style={styles.altButtonsRow}>
                {[analysis.recommendedAction, ...(analysis.alternativeActions || [])].map(
                  (alt, idx) => (
                    <TouchableOpacity
                      key={idx}
                      style={styles.altButton}
                      onPress={() => onAlternativeAction?.(action, alt)}
                    >
                      <Ionicons
                        name={ACTION_ICONS[alt as keyof typeof ACTION_ICONS] as any}
                        size={16}
                        color={Colors.primary}
                      />
                      <Text style={styles.altButtonText}>
                        {ACTION_LABELS[alt as keyof typeof ACTION_LABELS]}
                      </Text>
                    </TouchableOpacity>
                  )
                )}
              </View>
            </View>
          ) : (
            <View style={styles.mainActions}>
              <TouchableOpacity
                style={styles.dismissButton}
                onPress={() => onDismiss?.(action)}
              >
                <Text style={styles.dismissText}>Dismiss</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmButton, { backgroundColor: intentColor }]}
                onPress={() => onConfirm?.(action)}
              >
                <Ionicons name="checkmark" size={18} color="#FFF" />
                <Text style={styles.confirmText}>
                  {ACTION_LABELS[analysis.recommendedAction]}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {isCompleted && (
        <View style={styles.completedBanner}>
          <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
          <Text style={styles.completedText}>Action completed</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    marginHorizontal: Spacing.lg,
    marginVertical: Spacing.sm,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderLeftWidth: 3,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  intentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    gap: Spacing.xs,
  },
  intentLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  confidenceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    gap: 4,
  },
  confidenceDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  confidenceText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.medium,
  },
  image: {
    width: '100%',
    height: 160,
  },
  cardBody: {
    padding: Spacing.lg,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    marginBottom: Spacing.xs,
  },
  summary: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    lineHeight: 22,
    marginBottom: Spacing.lg,
  },
  entitiesContainer: {
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  entityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  entityKey: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
    fontWeight: FontWeight.medium,
  },
  entityValue: {
    fontSize: FontSize.sm,
    color: Colors.text,
    fontWeight: FontWeight.medium,
    textAlign: 'right',
    flex: 1,
    marginLeft: Spacing.md,
  },
  cardActions: {
    padding: Spacing.lg,
    paddingTop: 0,
  },
  mainActions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  dismissButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceLight,
  },
  dismissText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
  },
  confirmButton: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  confirmText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: '#FFF',
  },
  alternativeActions: {
    gap: Spacing.md,
  },
  alternativeLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
    marginBottom: Spacing.xs,
  },
  altButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  altButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surfaceLight,
    borderRadius: BorderRadius.md,
    gap: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  altButtonText: {
    fontSize: FontSize.sm,
    color: Colors.text,
    fontWeight: FontWeight.medium,
  },
  completedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    backgroundColor: Colors.success + '15',
    gap: Spacing.xs,
  },
  completedText: {
    fontSize: FontSize.sm,
    color: Colors.success,
    fontWeight: FontWeight.medium,
  },
  compactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    marginHorizontal: Spacing.lg,
    marginVertical: Spacing.xs,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  completedCard: {
    opacity: 0.7,
  },
  intentStrip: {
    width: 3,
    height: '100%',
    position: 'absolute',
    left: 0,
    borderTopLeftRadius: BorderRadius.lg,
    borderBottomLeftRadius: BorderRadius.lg,
  },
  compactImage: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.sm,
    marginLeft: Spacing.sm,
  },
  compactContent: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  compactTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  compactSummary: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  compactRight: {
    marginLeft: Spacing.md,
  },
});
