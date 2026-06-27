import React from 'react';
import { TouchableOpacity, Text, StyleSheet, Platform } from 'react-native';
import { router } from 'expo-router';
import { colors } from '@/theme/colors';

interface BackButtonProps {
  label?: string;
  onPress?: () => void;
  style?: object;
}

export default function BackButton({ label = 'Back', onPress, style }: BackButtonProps) {
  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      router.back();
    }
  };

  return (
    <TouchableOpacity style={[styles.button, style]} onPress={handlePress}>
      <Text style={styles.arrow}>←</Text>
      <Text style={styles.label}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  arrow: {
    fontSize: 20,
    color: colors.sage,
    lineHeight: 22,
  },
  label: {
    fontSize: 16,
    color: colors.sage,
    fontWeight: '500',
  },
});
