import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, ScrollView,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { colors } from '@/theme/colors';
import { EcoScanAPI } from '@/services/api';
import { AuthStorage } from '@/services/authStorage';

function getPasswordStrength(pw: string): { label: string; color: string; level: number } {
  if (pw.length === 0) return { label: '', color: 'transparent', level: 0 };
  if (pw.length < 6) return { label: 'Too short', color: colors.tierC, level: 1 };
  if (pw.length < 10) return { label: 'Moderate', color: colors.tierB, level: 2 };
  return { label: 'Strong 💪', color: colors.tierA, level: 3 };
}

export default function SignupScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const strength = getPasswordStrength(password);

  const handleSignup = async () => {
    setError('');
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('All fields are required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const { token, user } = await EcoScanAPI.signup(name.trim(), email.trim(), password);
      await AuthStorage.saveToken(token);
      await AuthStorage.saveUser(user);
      router.replace('/');
    } catch (err: any) {
      setError(err.message || 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.logoArea}>
        <Text style={styles.logo}>🌿</Text>
        <Text style={styles.appName}>Join EcoScan</Text>
        <Text style={styles.tagline}>Start your green journey today.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Create Account</Text>

        {!!error && <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View>}

        <Text style={styles.label}>Full Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Your Name"
          placeholderTextColor={colors.textMuted}
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          placeholder="you@example.com"
          placeholderTextColor={colors.textMuted}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Min. 6 characters"
          placeholderTextColor={colors.textMuted}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        {password.length > 0 && (
          <View style={styles.strengthRow}>
            {[1, 2, 3].map(i => (
              <View
                key={i}
                style={[styles.strengthBar, { backgroundColor: i <= strength.level ? strength.color : colors.border }]}
              />
            ))}
            <Text style={[styles.strengthLabel, { color: strength.color }]}>{strength.label}</Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleSignup}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color={colors.bgPrimary} />
            : <Text style={styles.buttonText}>Create Account</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity style={styles.linkRow} onPress={() => router.push('/login')}>
          <Text style={styles.linkText}>Already have an account? </Text>
          <Text style={styles.linkBold}>Log In</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: colors.bgPrimary, justifyContent: 'center', padding: 24 },
  logoArea: { alignItems: 'center', marginBottom: 32 },
  logo: { fontSize: 56 },
  appName: { fontSize: 34, fontWeight: '700', color: colors.gold, marginTop: 8 },
  tagline: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },
  card: { backgroundColor: colors.bgCard, borderRadius: 24, padding: 28, borderWidth: 1, borderColor: colors.border },
  title: { fontSize: 22, fontWeight: '700', color: colors.textPrimary, marginBottom: 20 },
  errorBox: { backgroundColor: '#3a1a1a', borderRadius: 10, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: '#8b3333' },
  errorText: { color: '#ff7070', fontSize: 13 },
  label: { fontSize: 13, color: colors.textSecondary, marginBottom: 6, marginTop: 14 },
  input: { backgroundColor: colors.bgCardElevated, borderRadius: 12, padding: 14, color: colors.textPrimary, fontSize: 15, borderWidth: 1, borderColor: colors.border },
  strengthRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  strengthBar: { flex: 1, height: 4, borderRadius: 4 },
  strengthLabel: { fontSize: 12, fontWeight: '600', marginLeft: 4 },
  button: { backgroundColor: colors.gold, borderRadius: 16, padding: 16, alignItems: 'center', marginTop: 24 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: colors.bgPrimary, fontWeight: '700', fontSize: 16 },
  linkRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  linkText: { color: colors.textSecondary, fontSize: 14 },
  linkBold: { color: colors.gold, fontSize: 14, fontWeight: '700' },
});
