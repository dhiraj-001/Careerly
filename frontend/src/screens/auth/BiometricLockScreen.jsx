import { Fingerprint } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PrimaryButton, SecondaryButton } from '../../components/Buttons';
import { GlassCard } from '../../components/GlassCard';
import { ScreenContainer } from '../../components/ScreenContainer';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export function BiometricLockScreen() {
  const { user, unlockWithBiometrics, logout } = useAuth();
  const { theme } = useTheme();
  const { colors, spacing, typography, radius } = theme;
  const [errorMsg, setErrorMsg] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  const handleUnlock = async () => {
    setErrorMsg('');
    setUnlocking(true);
    try {
      const res = await unlockWithBiometrics();
      if (!res.success) {
        setErrorMsg(
          res.warning ||
            (res.error && res.error !== 'user_cancel'
              ? `Authentication failed (${res.error}). Tap Unlock to try again.`
              : 'Authentication cancelled. Tap Unlock to try again.')
        );
      }
    } finally {
      setUnlocking(false);
    }
  };

  useEffect(() => {
    // Wait briefly so Android FragmentActivity is fully resumed before BiometricPrompt opens
    const timer = setTimeout(() => {
      handleUnlock();
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <View style={[styles.container, { padding: spacing.lg }]}>
        <GlassCard style={styles.card}>
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: colors.accentSoft, borderRadius: radius.pill },
            ]}
          >
            <Fingerprint size={32} color={colors.accent} />
          </View>

          <Text style={[typography.screenTitle, { color: colors.textPrimary, textAlign: 'center' }]}>
            Careerly
          </Text>
          <Text
            style={[
              typography.bodySmall,
              { color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xs },
            ]}
          >
            Locked for {user?.name || user?.email || 'your account'}
          </Text>

          {errorMsg ? (
            <Text
              style={[
                typography.meta,
                { color: colors.danger, textAlign: 'center', marginTop: spacing.md },
              ]}
            >
              {errorMsg}
            </Text>
          ) : null}

          <PrimaryButton
            title="Unlock with Biometrics"
            onPress={handleUnlock}
            loading={unlocking}
            icon={<Fingerprint size={18} color="#FFFFFF" />}
            style={{ width: '100%', marginTop: spacing.xl }}
          />

          <SecondaryButton
            title="Sign out & use password"
            onPress={logout}
            style={{ width: '100%', marginTop: spacing.sm }}
          />
        </GlassCard>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
  },
  card: {
    alignItems: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
});

