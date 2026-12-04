import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Shadows, Spacing, BorderRadius, FontSize, FontWeight } from '../constants/theme';
import { useApp } from '../context/AppContext';

export function CollectionsScreen() {
  const { state } = useApp();

  const collectionsWithCounts = state.collections.map((col) => ({
    ...col,
    count: state.actions.filter(
      (a) =>
        a.analysis.collectionType?.toLowerCase() === col.type &&
        (a.status === 'confirmed' || a.status === 'completed')
    ).length,
  }));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Collections</Text>
        <Text style={styles.subtitle}>Auto-organized by AI</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.grid}
        showsVerticalScrollIndicator={false}
      >
        {collectionsWithCounts.map((collection) => (
          <TouchableOpacity
            key={collection.id}
            style={styles.card}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: collection.color + '14' },
              ]}
            >
              <Ionicons
                name={collection.icon as any}
                size={26}
                color={collection.color}
              />
            </View>
            <Text style={styles.cardTitle}>{collection.name}</Text>
            <Text style={styles.cardCount}>
              {collection.count} {collection.count === 1 ? 'item' : 'items'}
            </Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity style={[styles.card, styles.addCard]} activeOpacity={0.7}>
          <View style={[styles.iconContainer, styles.addIconContainer]}>
            <Ionicons name="add" size={26} color={Colors.textTertiary} />
          </View>
          <Text style={[styles.cardTitle, { color: Colors.textTertiary }]}>
            New Collection
          </Text>
          <Text style={styles.cardCount}>Custom</Text>
        </TouchableOpacity>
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
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  title: {
    fontSize: 28,
    fontWeight: FontWeight.bold,
    letterSpacing: -0.5,
    color: Colors.text,
  },
  subtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.lg,
    paddingBottom: 120,
    gap: Spacing.md,
  },
  card: {
    width: '47%',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  addCard: {
    borderStyle: 'dashed',
    borderColor: Colors.border,
    backgroundColor: 'transparent',
  },
  iconContainer: {
    width: 54,
    height: 54,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  addIconContainer: {
    backgroundColor: Colors.surfaceLight,
  },
  cardTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    letterSpacing: -0.2,
    color: Colors.text,
    marginBottom: 4,
  },
  cardCount: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
  },
});
