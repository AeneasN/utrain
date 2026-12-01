import { StatusBar } from 'expo-status-bar';
import { useState, useEffect } from 'react';
import { TamaguiProvider, YStack, Text } from 'tamagui';
import config from './tamagui.config';
import AuthScreen from './src/components/AuthScreen';
import Dashboard from './src/components/Dashboard';
import OnboardingForm, { OnboardingData } from './src/components/OnboardingForm';
import { AuthResponse } from './src/types';
import { api } from './src/lib/api';

// Store onboarding status per user (by user ID)
const getOnboardingStorageKey = (userId: number) => `user_onboarding_completed_${userId}`;
const getOnboardingDataKey = (userId: number) => `user_onboarding_data_${userId}`;
const getOnboardingPendingKey = (userId: number) => `user_onboarding_pending_${userId}`;

export default function App() {
  const [authResponse, setAuthResponse] = useState<AuthResponse | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingData, setOnboardingData] = useState<OnboardingData | null>(null);

  useEffect(() => {
    console.log('App mounted');
    console.log('Tamagui config:', config);
    if (!config) {
      console.error('Tamagui config is missing!');
    }
  }, []);

  useEffect(() => {
    if (authResponse) {
      // Only show onboarding for clients, not trainers
      const roleLower = authResponse.user.role?.toLowerCase() || '';
      const isTrainer = authResponse.user.isTrainer === true;
      const isClient = !isTrainer && (roleLower === 'client' || roleLower === '' || authResponse.user.isTrainer === false);
      
      console.log('useEffect - User role:', roleLower, ', isTrainer:', authResponse.user.isTrainer, ', isClient:', isClient);
      
      if (isTrainer || roleLower === 'trainer') {
        // Trainer - skip onboarding
        console.log('useEffect - User is a trainer - skipping onboarding');
        setShowOnboarding(false);
        return;
      }

      // Check if onboarding has been completed (using localStorage for web)
      // Store onboarding status per user (by user ID)
      let onboardingCompleted = false;
      let storedData = null;
      
      if (typeof window !== 'undefined' && window.localStorage) {
        const onboardingKey = getOnboardingStorageKey(authResponse.user.id);
        const dataKey = getOnboardingDataKey(authResponse.user.id);
        onboardingCompleted = localStorage.getItem(onboardingKey) === 'true';
        storedData = localStorage.getItem(dataKey);
      }
      
      if (storedData) {
        try {
          setOnboardingData(JSON.parse(storedData));
        } catch (err) {
          console.error('Error parsing onboarding data:', err);
        }
      }

      // If user is a client and onboarding not completed, show onboarding
      console.log('useEffect - Onboarding completed for user', authResponse.user.id, '?', onboardingCompleted);
      if (!onboardingCompleted) {
        console.log('useEffect - Showing onboarding form');
        setShowOnboarding(true);
      } else {
        console.log('useEffect - Onboarding already completed - not showing');
        setShowOnboarding(false);
      }
    }
  }, [authResponse]);

  const handleAuthSuccess = (response: AuthResponse) => {
    setAuthResponse(response);
    // Set token in API client for authenticated requests
    api.setToken(response.token);
    console.log('Authentication successful:', response);
    console.log('User role:', response.user.role);
    console.log('User isTrainer:', response.user.isTrainer);
    
    // Only show onboarding for clients, not trainers
    // Check role (backend stores as lowercase "client" or "trainer")
    // Also check isTrainer boolean (false = client, true = trainer)
    const roleLower = response.user.role?.toLowerCase() || '';
    const isTrainer = response.user.isTrainer === true;
    const isClient = !isTrainer && (roleLower === 'client' || roleLower === '' || response.user.isTrainer === false);
    
    console.log('Is client?', isClient, '(role:', roleLower, ', isTrainer:', response.user.isTrainer, ', isTrainer check:', isTrainer, ')');
    
    if (isTrainer || roleLower === 'trainer') {
      // Trainer - skip onboarding
      console.log('User is a trainer - skipping onboarding');
      setShowOnboarding(false);
      return;
    }
    
    console.log('User is a client - checking onboarding status');
    
    // Check if onboarding is needed (for new client users)
    // Store onboarding status per user (by user ID)
    if (typeof window !== 'undefined' && window.localStorage) {
      const onboardingKey = getOnboardingStorageKey(response.user.id);
      const onboardingCompleted = localStorage.getItem(onboardingKey) === 'true';
      console.log('Onboarding completed for user', response.user.id, '?', onboardingCompleted);
      if (!onboardingCompleted) {
        console.log('Showing onboarding form for new client');
        setShowOnboarding(true);
      } else {
        console.log('Onboarding already completed - skipping');
        setShowOnboarding(false);
      }
    } else {
      // For new client users, always show onboarding if localStorage not available
      console.log('localStorage not available - showing onboarding');
      setShowOnboarding(true);
    }
  };

  const handleOnboardingComplete = (data: OnboardingData) => {
    // Store onboarding data in localStorage (for web) or AsyncStorage (for mobile)
    // Store per user (by user ID)
    if (typeof window !== 'undefined' && window.localStorage && authResponse) {
      const userId = authResponse.user.id;
      localStorage.setItem(getOnboardingStorageKey(userId), 'true');
      localStorage.setItem(getOnboardingDataKey(userId), JSON.stringify(data));
      localStorage.removeItem(getOnboardingPendingKey(userId)); // Remove pending flag
    }
    setOnboardingData(data);
    setShowOnboarding(false);
    console.log('Onboarding completed:', data);
  };

  const handleOnboardingSkip = () => {
    // Mark onboarding as pending (not completed, but skipped)
    // Store per user (by user ID)
    if (typeof window !== 'undefined' && window.localStorage && authResponse) {
      const userId = authResponse.user.id;
      localStorage.setItem(getOnboardingPendingKey(userId), 'true');
    }
    setShowOnboarding(false);
    console.log('Onboarding skipped - will show as pending task');
  };

  try {
    return (
      <TamaguiProvider config={config} defaultTheme="light">
        {!authResponse ? (
          <AuthScreen onAuthSuccess={handleAuthSuccess} />
        ) : showOnboarding ? (
          <OnboardingForm onComplete={handleOnboardingComplete} onSkip={handleOnboardingSkip} />
        ) : (
          <Dashboard
            user={authResponse.user}
            token={authResponse.token}
            onSignOut={() => {
              setAuthResponse(null);
              api.setToken(null);
              // Optionally clear onboarding data on sign out
              // localStorage.removeItem(ONBOARDING_STORAGE_KEY);
              // localStorage.removeItem(ONBOARDING_DATA_KEY);
            }}
          />
        )}
        <StatusBar style="auto" />
      </TamaguiProvider>
    );
  } catch (error) {
    console.error('App error:', error);
    return (
      <YStack flex={1} alignItems="center" justifyContent="center" padding="$4">
        <Text color="red">Error: {error instanceof Error ? error.message : 'Unknown error'}</Text>
      </YStack>
    );
  }
}
