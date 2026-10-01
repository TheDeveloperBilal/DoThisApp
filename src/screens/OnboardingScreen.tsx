import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Shadows, Spacing, BorderRadius, FontSize, FontWeight } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { markOnboardingComplete } from '../services/database';

const { width } = Dimensions.get('window');

interface OnboardingSlide {
  id: string;
  icon: string;
  iconTint: string;
  iconColor: string;
  title: string;
  subtitle: string;
  features: { icon: string; text: string }[];
}

const slides: OnboardingSlide[] = [
  {
    id: '1',
    icon: 'camera',
    iconTint: Colors.primarySoft,
    iconColor: Colors.primary,
    title: 'Screenshot anything',
    subtitle:
      'See something worth remembering? Just screenshot it. DoThis will handle the rest.',
    features: [
      { icon: 'calendar-outline', text: 'Events become calendar entries' },
      { icon: 'cart-outline', text: 'Products go to your wishlist' },
      { icon: 'location-outline', text: 'Places get saved instantly' },
    ],
  },
  {
    id: '2',
    icon: 'flash',
    iconTint: Colors.secondarySoft,
    iconColor: Colors.secondary,
    title: 'AI does the work',
    subtitle:
      'Our AI reads your screenshot, extracts the important details, and suggests the right action.',
    features: [
      { icon: 'scan-outline', text: 'Reads text, images, and context' },
      { icon: 'bulb-outline', text: 'Understands what you need' },
      { icon: 'shield-checkmark-outline', text: 'You confirm before anything happens' },
    ],
  },
  {
    id: '3',
    icon: 'checkmark-done',
    iconTint: Colors.successSoft,
    iconColor: Colors.success,
    title: 'One tap. Done.',
    subtitle:
      'Reminders, events, saved places, wishlists — all created with a single tap. Your 10 free actions start now.',
    features: [
      { icon: 'notifications-outline', text: 'Reminders & tasks auto-created' },
      { icon: 'folder-outline', text: 'Everything auto-organized' },
      { icon: 'gift-outline', text: '10 free actions to get started' },
    ],
  },
];

export function OnboardingScreen() {
  const { user, setOnboarded } = useAuth();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handleGetStarted = async () => {
    if (user) {
      try {
        await markOnboardingComplete(user.id);
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error('Failed to mark onboarding complete', error);
      }
    }
    setOnboarded();
  };

  const isLastSlide = currentIndex === slides.length - 1;

  const renderSlide = ({ item }: { item: OnboardingSlide }) => (
    <View style={styles.slide}>
      <View style={[styles.iconCircle, { backgroundColor: item.iconTint }]}>
        <Ionicons name={item.icon as any} size={52} color={item.iconColor} />
      </View>

      <Text style={styles.slideTitle}>{item.title}</Text>
      <Text style={styles.slideSubtitle}>{item.subtitle}</Text>

      <View style={styles.featuresContainer}>
        {item.features.map((f, idx) => (
          <View key={idx} style={styles.featureItem}>
            <View style={styles.featureIcon}>
              <Ionicons name={f.icon as any} size={19} color={item.iconColor} />
            </View>
            <Text style={styles.featureText}>{f.text}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        {currentIndex > 0 ? (
          <TouchableOpacity
            onPress={() => {
              flatListRef.current?.scrollToIndex({ index: currentIndex - 1 });
              setCurrentIndex(currentIndex - 1);
            }}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="arrow-back" size={24} color={Colors.text} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 24 }} />
        )}

        <View style={styles.dots}>
          {slides.map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.dot,
                idx === currentIndex && styles.dotActive,
              ]}
            />
          ))}
        </View>

        {!isLastSlide ? (
          <TouchableOpacity onPress={handleGetStarted} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderSlide}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
      />

      <View style={styles.footer}>
        {isLastSlide ? (
          <TouchableOpacity
            style={styles.getStartedButton}
            onPress={handleGetStarted}
            activeOpacity={0.8}
          >
            <Text style={styles.getStartedText}>Get Started</Text>
            <Ionicons name="arrow-forward" size={20} color="#FFF" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.nextButton}
            onPress={handleNext}
            activeOpacity={0.8}
          >
            <Text style={styles.nextText}>Next</Text>
            <Ionicons name="arrow-forward" size={18} color="#FFF" />
          </TouchableOpacity>
        )}
      </View>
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
    paddingVertical: Spacing.md,
  },
  dots: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#DCE1E8',
  },
  dotActive: {
    width: 24,
    backgroundColor: Colors.primary,
  },
  skipText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
  },
  slide: {
    width,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxxl,
  },
  iconCircle: {
    width: 118,
    height: 118,
    borderRadius: 38,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.xxxl,
  },
  slideTitle: {
    fontSize: 30,
    fontWeight: FontWeight.bold,
    letterSpacing: -0.6,
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  slideSubtitle: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: Spacing.xxxl,
  },
  featuresContainer: {
    width: '100%',
    gap: Spacing.sm,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureText: {
    fontSize: FontSize.md,
    color: Colors.text,
    fontWeight: FontWeight.medium,
    flex: 1,
  },
  footer: {
    paddingHorizontal: Spacing.xxl,
    paddingBottom: Spacing.xxl,
  },
  nextButton: {
    flexDirection: 'row',
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    ...Shadows.button,
  },
  nextText: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: '#FFF',
  },
  getStartedButton: {
    flexDirection: 'row',
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    ...Shadows.button,
  },
  getStartedText: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: '#FFF',
  },
});
