import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { colors } from '@/theme/colors';

interface ComingSoonModalProps {
  visible: boolean;
  featureName?: string;
  onClose: () => void;
}

export default function ComingSoonModal({ visible, featureName = 'This Feature', onClose }: ComingSoonModalProps) {
  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.emoji}>🚀</Text>
          <Text style={styles.title}>Coming Soon!</Text>
          <Text style={styles.subtitle}>
            <Text style={styles.featureName}>{featureName}</Text>
            {'\n'}is under construction and will be available soon.
          </Text>
          <View style={styles.tagRow}>
            <View style={styles.tag}>
              <Text style={styles.tagText}>🌿 EcoScan Pro</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.button} onPress={onClose}>
            <Text style={styles.buttonText}>Got it!</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: 24,
    padding: 32,
    width: Dimensions.get('window').width * 0.85,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  emoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.gold,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  featureName: {
    color: colors.sageLight,
    fontWeight: '600',
  },
  tagRow: {
    marginBottom: 24,
  },
  tag: {
    backgroundColor: colors.bgCardElevated,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.sage,
  },
  tagText: {
    color: colors.sage,
    fontSize: 13,
    fontWeight: '600',
  },
  button: {
    backgroundColor: colors.gold,
    borderRadius: 16,
    paddingHorizontal: 40,
    paddingVertical: 14,
  },
  buttonText: {
    color: colors.bgPrimary,
    fontWeight: '700',
    fontSize: 16,
  },
});
