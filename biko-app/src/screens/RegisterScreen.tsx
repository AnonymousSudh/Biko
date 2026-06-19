import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useApp } from '../context/AppContext';
import { COLORS, SIZES, SHADOWS } from '../utils/theme';

export const RegisterScreen = ({ navigation }: any) => {
  const { register, showToast } = useApp();
  const [step, setStep] = useState(1);
  
  // Step 1 States
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Step 2 States
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [phone, setPhone] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Focus states
  const [nameFocused, setNameFocused] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmFocused, setConfirmFocused] = useState(false);
  const [cityFocused, setCityFocused] = useState(false);
  const [pincodeFocused, setPincodeFocused] = useState(false);
  const [phoneFocused, setPhoneFocused] = useState(false);

  const handleNextStep = () => {
    if (!name.trim()) {
      showToast('Please enter your full name.', 'warning');
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      showToast('Please enter a valid email address.', 'warning');
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      showToast('Password must be at least 6 characters.', 'warning');
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      showToast('Passwords do not match.', 'warning');
      setError('Passwords do not match.');
      return;
    }

    setError(null);
    setStep(2);
  };

  const handleRegister = async () => {
    if (!city.trim()) {
      showToast('Please enter your current city / location.', 'warning');
      setError('Please enter your current city / location.');
      return;
    }
    if (pincode.length !== 6 || isNaN(Number(pincode))) {
      showToast('Please enter a valid 6-digit pincode.', 'warning');
      setError('Please enter a valid 6-digit pincode.');
      return;
    }
    if (phone.length < 10 || isNaN(Number(phone))) {
      showToast('Please enter a valid 10-digit mobile number.', 'warning');
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setError(null);
    setLoading(true);
    const result = await register(name, email, password, phone, city, pincode);
    setLoading(false);
    if (!result.success) {
      showToast(result.error, 'error');
      setError(result.error);
    } else {
      showToast('Account created successfully! Welcome to BIKO.', 'success');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          
          {/* Header */}
          <View style={styles.header}>
            <View style={[styles.logoContainer, SHADOWS.glow]}>
              <Text style={styles.logoText}>B</Text>
            </View>
            <Text style={styles.appName}>Create Account</Text>
            <Text style={styles.tagline}>Join BIKO and start riding today</Text>
          </View>

          {/* Form */}
          <View style={styles.formCard}>
            
            {/* Step Wizard Progress Header */}
            <View style={styles.stepProgressContainer}>
              <View style={[styles.stepDot, step >= 1 && styles.stepDotActive]}>
                <Text style={styles.stepDotText}>1</Text>
              </View>
              <View style={[styles.stepProgressLine, step >= 2 && styles.stepProgressLineActive]} />
              <View style={[styles.stepDot, step >= 2 && styles.stepDotActive]}>
                <Text style={styles.stepDotText}>2</Text>
              </View>
            </View>
            <Text style={styles.stepLabel}>
              {step === 1 ? 'Credentials' : 'Location Details'} (Step {step} of 2)
            </Text>

            {error && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {step === 1 ? (
              /* ================= STEP 1: CREDENTIALS ================= */
              <View>
                {/* Name Field */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Full Name</Text>
                  <TextInput
                    style={[
                      styles.input,
                      nameFocused && styles.inputFocused,
                    ]}
                    placeholder="Enter your name"
                    placeholderTextColor={COLORS.textMuted}
                    value={name}
                    onChangeText={setName}
                    onFocus={() => setNameFocused(true)}
                    onBlur={() => setNameFocused(false)}
                  />
                </View>

                {/* Email Field */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Email Address</Text>
                  <TextInput
                    style={[
                      styles.input,
                      emailFocused && styles.inputFocused,
                    ]}
                    placeholder="Enter your email"
                    placeholderTextColor={COLORS.textMuted}
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    onFocus={() => setEmailFocused(true)}
                    onBlur={() => setEmailFocused(false)}
                  />
                </View>

                {/* Password Field */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Password</Text>
                  <TextInput
                    style={[
                      styles.input,
                      passwordFocused && styles.inputFocused,
                    ]}
                    placeholder="Create a password"
                    placeholderTextColor={COLORS.textMuted}
                    secureTextEntry
                    value={password}
                    onChangeText={setPassword}
                    autoCapitalize="none"
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
                  />
                </View>

                {/* Confirm Password Field */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Confirm Password</Text>
                  <TextInput
                    style={[
                      styles.input,
                      confirmFocused && styles.inputFocused,
                    ]}
                    placeholder="Confirm your password"
                    placeholderTextColor={COLORS.textMuted}
                    secureTextEntry
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    autoCapitalize="none"
                    onFocus={() => setConfirmFocused(true)}
                    onBlur={() => setConfirmFocused(false)}
                  />
                </View>

                {/* Next Button */}
                <TouchableOpacity
                  style={[styles.buttonContainer, SHADOWS.glow]}
                  onPress={handleNextStep}
                >
                  <LinearGradient
                    colors={[COLORS.primary, COLORS.primaryDark]}
                    style={styles.gradientButton}
                  >
                    <Text style={styles.buttonText}>Continue →</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            ) : (
              /* ================= STEP 2: PROFILE DETAILS ================= */
              <View>
                {/* City / Current Location Field */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Current City / Location</Text>
                  <TextInput
                    style={[
                      styles.input,
                      cityFocused && styles.inputFocused,
                    ]}
                    placeholder="e.g., Bengaluru, Mumbai"
                    placeholderTextColor={COLORS.textMuted}
                    value={city}
                    onChangeText={setCity}
                    onFocus={() => setCityFocused(true)}
                    onBlur={() => setCityFocused(false)}
                  />
                </View>

                {/* Pincode Field */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Local Pincode (to find bikes near you)</Text>
                  <TextInput
                    style={[
                      styles.input,
                      pincodeFocused && styles.inputFocused,
                    ]}
                    placeholder="6-digit pincode"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="number-pad"
                    maxLength={6}
                    value={pincode}
                    onChangeText={setPincode}
                    onFocus={() => setPincodeFocused(true)}
                    onBlur={() => setPincodeFocused(false)}
                  />
                </View>

                {/* Mobile Number Field */}
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Mobile Number</Text>
                  <TextInput
                    style={[
                      styles.input,
                      phoneFocused && styles.inputFocused,
                    ]}
                    placeholder="10-digit number"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="phone-pad"
                    maxLength={15}
                    value={phone}
                    onChangeText={setPhone}
                    onFocus={() => setPhoneFocused(true)}
                    onBlur={() => setPhoneFocused(false)}
                  />
                </View>

                {/* Back & Submit Row */}
                <View style={styles.btnRow}>
                  <TouchableOpacity
                    style={[styles.backButton, { flex: 1 }]}
                    onPress={() => setStep(1)}
                    disabled={loading}
                  >
                    <Text style={styles.backButtonText}>← Back</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.buttonContainer, SHADOWS.glow, { flex: 2, marginTop: 0 }]}
                    onPress={handleRegister}
                    disabled={loading}
                  >
                    <LinearGradient
                      colors={[COLORS.primary, COLORS.primaryDark]}
                      style={styles.gradientButton}
                    >
                      {loading ? (
                        <ActivityIndicator color={COLORS.white} />
                      ) : (
                        <Text style={styles.buttonText}>Complete & Ride</Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Footer Options */}
            <View style={styles.footerLinks}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.linkText}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SIZES.lg,
    paddingBottom: SIZES.xxl,
  },
  header: {
    alignItems: 'center',
    marginBottom: SIZES.lg,
  },
  logoContainer: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SIZES.md,
  },
  logoText: {
    color: COLORS.white,
    fontSize: 30,
    fontWeight: '900',
  },
  appName: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
  },
  tagline: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginTop: SIZES.xs,
  },
  formCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: SIZES.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.light,
  },
  stepProgressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SIZES.xs,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepDotActive: {
    backgroundColor: COLORS.primary,
  },
  stepDotText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },
  stepProgressLine: {
    width: 60,
    height: 3,
    backgroundColor: COLORS.border,
    marginHorizontal: SIZES.xs,
    borderRadius: 2,
  },
  stepProgressLineActive: {
    backgroundColor: COLORS.primary,
  },
  stepLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: SIZES.md,
    letterSpacing: 0.5,
  },
  errorContainer: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 12,
    padding: SIZES.md,
    marginBottom: SIZES.md,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)',
  },
  errorText: {
    color: COLORS.error,
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: SIZES.md,
  },
  label: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.surfaceLight,
    color: COLORS.text,
    borderRadius: 14,
    paddingHorizontal: SIZES.md,
    paddingVertical: Platform.OS === 'ios' ? 14 : 10,
    fontSize: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputFocused: {
    borderColor: COLORS.primary,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SIZES.sm,
    marginTop: SIZES.md,
  },
  backButton: {
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingVertical: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  buttonContainer: {
    marginTop: SIZES.md,
    borderRadius: 14,
    overflow: 'hidden',
  },
  gradientButton: {
    paddingVertical: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  footerLinks: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: SIZES.lg,
  },
  footerText: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
  linkText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
  },
});
