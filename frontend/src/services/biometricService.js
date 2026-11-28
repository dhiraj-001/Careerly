import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const BIOMETRIC_ENABLED_KEY = 'ct_biometric_lock_enabled';

export async function getBiometricAvailability() {
  if (Platform.OS === 'web') {
    return { available: false, label: 'Biometrics' };
  }

  try {
    const [hasHardware, isEnrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);

    if (!hasHardware || !isEnrolled) {
      return { available: false, label: 'Biometrics' };
    }

    let label = 'Biometrics';
    if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      label = Platform.OS === 'ios' ? 'Face ID' : 'Face Unlock';
    } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      label = Platform.OS === 'ios' ? 'Touch ID' : 'Fingerprint';
    }

    return { available: true, label };
  } catch {
    return { available: false, label: 'Biometrics' };
  }
}

export async function isBiometricLockEnabled() {
  try {
    const val = await SecureStore.getItemAsync(BIOMETRIC_ENABLED_KEY);
    return val === 'true';
  } catch {
    return false;
  }
}

export async function setBiometricLockEnabled(enabled) {
  if (enabled) {
    await SecureStore.setItemAsync(BIOMETRIC_ENABLED_KEY, 'true');
  } else {
    await SecureStore.deleteItemAsync(BIOMETRIC_ENABLED_KEY).catch(() => {});
  }
}

export async function authenticateWithBiometrics(promptMessage = 'Unlock Careerly') {
  if (Platform.OS === 'web') {
    return { success: false, error: 'unsupported' };
  }

  try {
    // Primary: explicit biometric prompt (avoids Android BIOMETRIC_WEAK + DEVICE_CREDENTIAL OEM issues)
    const primary = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Cancel',
      disableDeviceFallback: true,
      biometricsSecurityLevel: 'weak',
    });

    if (primary.success) {
      return { success: true };
    }

    // Do not re-prompt if the user explicitly cancelled or another prompt is active
    if (primary.error === 'user_cancel' || primary.error === 'system_cancel' || primary.error === 'app_cancel') {
      return { success: false, error: primary.error, warning: primary.warning };
    }

    // Fallback: strong biometrics + device PIN/pattern/passcode
    const fallback = await LocalAuthentication.authenticateAsync({
      promptMessage,
      fallbackLabel: 'Use device passcode',
      disableDeviceFallback: false,
      biometricsSecurityLevel: 'strong',
    });

    return {
      success: Boolean(fallback.success),
      error: fallback.error,
      warning: fallback.warning,
    };
  } catch (err) {
    return { success: false, error: err?.message || 'Biometric authentication failed' };
  }
}
