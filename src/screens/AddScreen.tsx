import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../constants/theme';
import { AnalyzingOverlay } from '../components/AnalyzingOverlay';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { analyzeImage, analyzeText } from '../services/ai';
import { saveAction, uploadScreenshot, resolveImageUrl } from '../services/database';
import { DoThisAction } from '../types';

const { width } = Dimensions.get('window');

export function AddScreen({ navigation }: any) {
  const { state, dispatch } = useApp();
  const { user } = useAuth();
  const [textInput, setTextInput] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const pickImage = async (useCamera: boolean) => {
    const permission = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please grant access to continue.');
      return;
    }

    const result = useCamera
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.8,
          allowsEditing: false,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.8,
          allowsEditing: false,
        });

    if (!result.canceled && result.assets[0]) {
      const uri = result.assets[0].uri;
      setSelectedImage(uri);
      await processImage(uri);
    }
  };

  const processImage = async (uri: string) => {
    setIsAnalyzing(true);
    try {
      if (!user) {
        throw new Error('You need to be signed in to save actions.');
      }

      // Any failure here (AI, upload, or save) throws and is reported
      // below — we never substitute fake analysis results.
      const analysis = await analyzeImage(uri);
      const imagePath = await uploadScreenshot(user.id, uri);
      const imageUrl = await resolveImageUrl(imagePath);
      const dbId = await saveAction(user.id, analysis, imagePath);

      const newAction: DoThisAction = {
        id: dbId,
        imageUri: imageUrl ?? undefined,
        analysis,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      dispatch({ type: 'ADD_ACTION', payload: newAction });

      setIsAnalyzing(false);
      setSelectedImage(null);
      setTimeout(() => {
        navigation.navigate('Home');
      }, 500);
    } catch (error) {
      setIsAnalyzing(false);
      const message =
        error instanceof Error ? error.message : 'Could not analyze the image.';
      Alert.alert('Something went wrong', message, [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => setSelectedImage(null),
        },
        { text: 'Try again', onPress: () => processImage(uri) },
      ]);
    }
  };

  const processText = async () => {
    if (!textInput.trim()) return;
    const submittedText = textInput.trim();
    setIsAnalyzing(true);
    try {
      if (!user) {
        throw new Error('You need to be signed in to save actions.');
      }

      const analysis = await analyzeText(submittedText);
      const dbId = await saveAction(user.id, analysis, null, submittedText);

      const newAction: DoThisAction = {
        id: dbId,
        textInput: submittedText,
        analysis,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      dispatch({ type: 'ADD_ACTION', payload: newAction });

      setIsAnalyzing(false);
      setTextInput('');
      setTimeout(() => {
        navigation.navigate('Home');
      }, 500);
    } catch (error) {
      setIsAnalyzing(false);
      const message =
        error instanceof Error ? error.message : 'Could not analyze the text.';
      Alert.alert('Something went wrong', message, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Try again', onPress: () => processText() },
      ]);
    }
  };

  const pasteFromClipboard = async () => {
    const text = await Clipboard.getStringAsync();
    if (text) {
      setTextInput(text);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AnalyzingOverlay visible={isAnalyzing} imageUri={selectedImage ?? undefined} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.title}>Add to DoThis</Text>
            <Text style={styles.subtitle}>
              Screenshot, photo, or text — we'll handle it
            </Text>
          </View>

          <View style={styles.inputSection}>
            <Text style={styles.sectionLabel}>CAPTURE</Text>
            <View style={styles.captureButtons}>
              <TouchableOpacity
                style={styles.captureButton}
                onPress={() => pickImage(false)}
                activeOpacity={0.7}
              >
                <View style={[styles.captureIcon, { backgroundColor: Colors.primary + '15' }]}>
                  <Ionicons name="images" size={28} color={Colors.primary} />
                </View>
                <Text style={styles.captureLabel}>Screenshot</Text>
                <Text style={styles.captureDesc}>From camera roll</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.captureButton}
                onPress={() => pickImage(true)}
                activeOpacity={0.7}
              >
                <View style={[styles.captureIcon, { backgroundColor: Colors.secondary + '15' }]}>
                  <Ionicons name="camera" size={28} color={Colors.secondary} />
                </View>
                <Text style={styles.captureLabel}>Photo</Text>
                <Text style={styles.captureDesc}>Take a picture</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.captureButton}
                onPress={pasteFromClipboard}
                activeOpacity={0.7}
              >
                <View style={[styles.captureIcon, { backgroundColor: Colors.accent + '15' }]}>
                  <Ionicons name="clipboard" size={28} color={Colors.accent} />
                </View>
                <Text style={styles.captureLabel}>Paste</Text>
                <Text style={styles.captureDesc}>From clipboard</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.inputSection}>
            <Text style={styles.sectionLabel}>TYPE OR PASTE</Text>
            <View style={styles.textInputContainer}>
              <TextInput
                style={styles.textInput}
                placeholder="Paste a URL, type a note, or describe what you need..."
                placeholderTextColor={Colors.textTertiary}
                multiline
                value={textInput}
                onChangeText={setTextInput}
                textAlignVertical="top"
              />
              {textInput.trim().length > 0 && (
                <TouchableOpacity
                  style={styles.analyzeButton}
                  onPress={processText}
                  activeOpacity={0.8}
                >
                  <Ionicons name="arrow-forward" size={20} color="#FFF" />
                  <Text style={styles.analyzeText}>Analyze</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.tipsSection}>
            <Text style={styles.tipsTitle}>What works great</Text>
            {[
              'Screenshots of event invites or messages with plans',
              'Product pages from any shopping app or website',
              'Restaurant or travel posts from Instagram/TikTok',
              'Bill statements or payment due notices',
              'Study notes or lecture slides',
            ].map((tip, idx) => (
              <View key={idx} style={styles.tipRow}>
                <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  header: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  title: {
    fontSize: FontSize.xxxl,
    fontWeight: FontWeight.heavy,
    color: Colors.text,
  },
  subtitle: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  inputSection: {
    paddingHorizontal: Spacing.xl,
  },
  sectionLabel: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.textTertiary,
    letterSpacing: 1.5,
    marginBottom: Spacing.md,
  },
  captureButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  captureButton: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  captureIcon: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  captureLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  captureDesc: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xl,
    gap: Spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    fontWeight: FontWeight.semibold,
  },
  textInputContainer: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  textInput: {
    padding: Spacing.lg,
    fontSize: FontSize.md,
    color: Colors.text,
    minHeight: 100,
  },
  analyzeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    margin: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
  },
  analyzeText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: '#FFF',
  },
  tipsSection: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxl,
    gap: Spacing.md,
  },
  tipsTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textTertiary,
    marginBottom: Spacing.xs,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  tipText: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    flex: 1,
  },
});
