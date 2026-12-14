import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Per-user onboarding state. AsyncStorage works on iOS, Android and web
 * (on web it reads and writes the same localStorage keys the app used before).
 */
const completedKey = (userId: number) => `user_onboarding_completed_${userId}`;
const dataKey = (userId: number) => `user_onboarding_data_${userId}`;
const pendingKey = (userId: number) => `user_onboarding_pending_${userId}`;

export type OnboardingStatus = 'completed' | 'pending' | 'new';

export async function getOnboardingStatus(userId: number): Promise<OnboardingStatus> {
  try {
    const [completed, pending] = await Promise.all([
      AsyncStorage.getItem(completedKey(userId)),
      AsyncStorage.getItem(pendingKey(userId)),
    ]);
    if (completed === 'true') return 'completed';
    if (pending === 'true') return 'pending';
    return 'new';
  } catch {
    // If storage is unavailable, don't block the user behind onboarding.
    return 'pending';
  }
}

export async function markOnboardingCompleted(userId: number, data: unknown): Promise<void> {
  await AsyncStorage.multiSet([
    [completedKey(userId), 'true'],
    [dataKey(userId), JSON.stringify(data)],
  ]);
  await AsyncStorage.removeItem(pendingKey(userId));
}

export async function markOnboardingSkipped(userId: number): Promise<void> {
  await AsyncStorage.setItem(pendingKey(userId), 'true');
}
