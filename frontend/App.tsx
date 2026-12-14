import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TamaguiProvider } from 'tamagui';
import config from './tamagui.config';
import AuthScreen from './src/components/AuthScreen';
import Dashboard, { isTrainerUser } from './src/components/Dashboard';
import OnboardingForm, { OnboardingData } from './src/components/OnboardingForm';
import { AuthResponse } from './src/types';
import { api } from './src/lib/api';
import { getOnboardingStatus, markOnboardingCompleted, markOnboardingSkipped, OnboardingStatus } from './src/lib/storage';
import { palette } from './src/theme/palette';

export default function App() {
  const [auth, setAuth] = useState<AuthResponse | null>(null);
  /** null while we read it from storage after sign-in. */
  const [onboarding, setOnboarding] = useState<OnboardingStatus | null>(null);

  const handleAuthSuccess = async (response: AuthResponse) => {
    api.setToken(response.token);
    setOnboarding(null);
    setAuth(response);
    // Trainers never see client onboarding.
    setOnboarding(isTrainerUser(response.user) ? 'completed' : await getOnboardingStatus(response.user.id));
  };

  const handleOnboardingComplete = async (data: OnboardingData) => {
    setOnboarding('completed');
    if (auth) {
      try {
        await markOnboardingCompleted(auth.user.id, data);
      } catch (e) {
        console.error('Could not save onboarding answers:', e);
      }
    }
  };

  const handleOnboardingSkip = async () => {
    setOnboarding('pending');
    if (auth) {
      try {
        await markOnboardingSkipped(auth.user.id);
      } catch (e) {
        console.error('Could not save onboarding state:', e);
      }
    }
  };

  const handleSignOut = () => {
    api.setToken(null);
    setAuth(null);
    setOnboarding(null);
  };

  let screen: React.ReactNode;
  if (!auth) {
    screen = <AuthScreen onAuthSuccess={handleAuthSuccess} />;
  } else if (onboarding == null) {
    screen = (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.canvas }}>
        <ActivityIndicator size="large" color={palette.ink} />
      </View>
    );
  } else if (onboarding === 'new') {
    screen = <OnboardingForm onComplete={handleOnboardingComplete} onSkip={handleOnboardingSkip} />;
  } else {
    screen = (
      <Dashboard
        user={auth.user}
        onboardingPending={onboarding === 'pending'}
        onOnboardingComplete={handleOnboardingComplete}
        onOnboardingSkip={handleOnboardingSkip}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <SafeAreaProvider>
      <TamaguiProvider config={config} defaultTheme="light">
        <View style={{ flex: 1, backgroundColor: palette.canvas }}>{screen}</View>
        <StatusBar style="dark" />
      </TamaguiProvider>
    </SafeAreaProvider>
  );
}
