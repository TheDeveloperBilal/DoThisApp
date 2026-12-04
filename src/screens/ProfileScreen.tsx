import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Shadows, Spacing, BorderRadius, FontSize, FontWeight } from '../constants/theme';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

export function ProfileScreen() {
  const { state } = useApp();
  const { user, profile, signOut } = useAuth();

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };
  const usagePercent = (state.actionsUsed / state.maxFreeActions) * 100;

  const menuSections = [
    {
      title: 'Account',
      items: [
        { icon: 'person-outline', label: 'Profile', desc: 'Name, email, preferences' },
        { icon: 'shield-outline', label: 'Privacy', desc: 'Data, permissions, deletion' },
        { icon: 'notifications-outline', label: 'Notifications', desc: 'Reminders & alerts' },
      ],
    },
    {
      title: 'Integrations',
      items: [
        { icon: 'calendar-outline', label: 'Calendar', desc: 'Google Calendar, Apple Calendar' },
        { icon: 'map-outline', label: 'Maps', desc: 'Google Maps, Apple Maps' },
        { icon: 'checkbox-outline', label: 'Tasks', desc: 'Reminders, Todoist, Things' },
      ],
    },
    {
      title: 'AI Preferences',
      items: [
        { icon: 'flash-outline', label: 'Auto-Actions', desc: 'Trusted action types' },
        { icon: 'bulb-outline', label: 'Smart Suggestions', desc: 'Personalized recommendations' },
      ],
    },
    {
      title: 'Support',
      items: [
        { icon: 'help-circle-outline', label: 'Help Center', desc: 'FAQs and guides' },
        { icon: 'chatbubble-outline', label: 'Feedback', desc: 'Tell us what you think' },
        { icon: 'star-outline', label: 'Rate DoThis', desc: 'Leave a review' },
      ],
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
        </View>

        <View style={styles.planCard}>
          <View style={styles.planHeader}>
            <View style={styles.planIcon}>
              <Ionicons
                name={state.isPro ? 'diamond' : 'flash'}
                size={20}
                color={Colors.primary}
              />
            </View>
            <View style={styles.planInfo}>
              <Text style={styles.planLabel}>
                {state.isPro ? 'Growth Plan' : 'Free Plan'}
              </Text>
              <Text style={styles.planDesc}>
                {state.isPro
                  ? 'Unlimited AI actions'
                  : `${state.maxFreeActions - state.actionsUsed} actions remaining`}
              </Text>
            </View>
            {!state.isPro && (
              <TouchableOpacity style={styles.upgradeButton} activeOpacity={0.8}>
                <Text style={styles.upgradeText}>Upgrade</Text>
              </TouchableOpacity>
            )}
          </View>

          {!state.isPro && (
            <View style={styles.usageBarContainer}>
              <View style={styles.usageBar}>
                <View
                  style={[
                    styles.usageBarFill,
                    {
                      width: `${Math.min(usagePercent, 100)}%`,
                      backgroundColor:
                        usagePercent > 80 ? Colors.error : Colors.primary,
                    },
                  ]}
                />
              </View>
              <Text style={styles.usageLabel}>
                {state.actionsUsed} of {state.maxFreeActions} actions used
              </Text>
            </View>
          )}
        </View>

        <TouchableOpacity style={styles.referralCard} activeOpacity={0.7}>
          <View style={styles.referralIcon}>
            <Ionicons name="gift" size={22} color={Colors.accent} />
          </View>
          <View style={styles.referralLeft}>
            <Text style={styles.referralTitle}>Invite Friends</Text>
            <Text style={styles.referralDesc}>
              Get +20 actions per friend who joins
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
        </TouchableOpacity>

        {menuSections.map((section) => (
          <View key={section.title} style={styles.menuSection}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.menuGroup}>
              {section.items.map((item, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.menuItem,
                    idx < section.items.length - 1 && styles.menuItemBorder,
                  ]}
                  activeOpacity={0.7}
                >
                  <View style={styles.menuItemIcon}>
                    <Ionicons
                      name={item.icon as any}
                      size={19}
                      color={Colors.textSecondary}
                    />
                  </View>
                  <View style={styles.menuItemContent}>
                    <Text style={styles.menuItemLabel}>{item.label}</Text>
                    <Text style={styles.menuItemDesc}>{item.desc}</Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={Colors.textTertiary}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <TouchableOpacity
          style={styles.signOutButton}
          onPress={handleSignOut}
          activeOpacity={0.7}
        >
          <Ionicons name="log-out-outline" size={19} color={Colors.error} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {profile?.display_name || user?.email || 'DoThis User'}
          </Text>
          <Text style={styles.footerText}>DoThis v1.0.0</Text>
        </View>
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
  planCard: {
    marginHorizontal: Spacing.xl,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.primary + '35',
    marginBottom: Spacing.lg,
    ...Shadows.card,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  planIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  planInfo: {
    flex: 1,
  },
  planLabel: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    letterSpacing: -0.2,
    color: Colors.text,
  },
  planDesc: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  upgradeButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    ...Shadows.button,
  },
  upgradeText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: '#FFF',
  },
  usageBarContainer: {
    marginTop: Spacing.lg,
  },
  usageBar: {
    height: 6,
    backgroundColor: Colors.surfaceLight,
    borderRadius: 3,
    overflow: 'hidden',
  },
  usageBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  usageLabel: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginTop: Spacing.sm,
  },
  referralCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.xl,
    backgroundColor: Colors.accentSoft,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.accent + '25',
    gap: Spacing.md,
  },
  referralIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  referralLeft: {
    flex: 1,
  },
  referralTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  referralDesc: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  menuSection: {
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textTertiary,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: Spacing.md,
  },
  menuGroup: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  menuItemIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuItemContent: {
    flex: 1,
  },
  menuItemLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
    color: Colors.text,
  },
  menuItemDesc: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  footer: {
    alignItems: 'center',
    padding: Spacing.xxl,
    paddingBottom: 130,
    gap: Spacing.xs,
  },
  footerText: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.errorSoft,
    borderWidth: 1,
    borderColor: Colors.error + '25',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  signOutText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.error,
  },
});
