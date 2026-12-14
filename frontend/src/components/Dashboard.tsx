import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { User } from '../types';
import { confirm } from '../lib/confirm';
import { palette, radius, space } from '../theme/palette';
import { AppText, Button, IconButton, IconName, Sheet } from './ui';
import OnboardingForm, { OnboardingData } from './OnboardingForm';
import HomeScreen from '../screens/HomeScreen';
import ProgramsScreen from '../screens/ProgramsScreen';

type Tab = 'home' | 'programs' | 'nutrition' | 'social' | 'settings';

const TABS: { id: Tab; label: string; icon: IconName; activeIcon: IconName; soon?: boolean }[] = [
  { id: 'home', label: 'Home', icon: 'today-outline', activeIcon: 'today' },
  { id: 'programs', label: 'Programs', icon: 'barbell-outline', activeIcon: 'barbell' },
  { id: 'nutrition', label: 'Nutrition', icon: 'restaurant-outline', activeIcon: 'restaurant', soon: true },
  { id: 'social', label: 'Social', icon: 'people-outline', activeIcon: 'people', soon: true },
  { id: 'settings', label: 'Settings', icon: 'settings-outline', activeIcon: 'settings', soon: true },
];

export function isTrainerUser(user: User) {
  return user.isTrainer === true || user.role?.toUpperCase() === 'TRAINER';
}

function formatAccountCreated(createdAt: unknown): string {
  if (createdAt == null || createdAt === '') return 'Not available';
  let d: Date | null = null;
  if (typeof createdAt === 'string') {
    d = new Date(createdAt);
  } else if (Array.isArray(createdAt) && createdAt.length >= 3) {
    const [y, mo, day, h = 0, min = 0, sec = 0] = createdAt.map(Number);
    d = new Date(y, mo - 1, day, h, min, sec);
  }
  return d && !isNaN(d.getTime()) ? d.toLocaleDateString(undefined, { dateStyle: 'long' }) : 'Not available';
}

interface DashboardProps {
  user: User;
  onboardingPending: boolean;
  onOnboardingComplete: (data: OnboardingData) => void;
  onOnboardingSkip: () => void;
  onSignOut: () => void;
}

export default function Dashboard({ user, onboardingPending, onOnboardingComplete, onOnboardingSkip, onSignOut }: DashboardProps) {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('home');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const isTrainer = isTrainerUser(user);
  const firstName = user.name?.trim().split(/\s+/)[0] || 'there';

  const handleSignOut = async () => {
    if (await confirm('Sign out?', "You'll need your email and password to sign back in.", 'Sign out', { destructive: true })) {
      setShowProfile(false);
      onSignOut();
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.canvas }}>
      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + space.xs }]}>
        <View style={{ flex: 1 }}>
          <AppText kind="headline">{`Hi, ${firstName}`}</AppText>
          {isTrainer ? (
            <AppText kind="caption" color={palette.inkMuted}>
              Trainer
            </AppText>
          ) : null}
        </View>
        <IconButton icon="person-circle-outline" label="Profile" onPress={() => setShowProfile(true)} />
      </View>

      {/* Content */}
      <View style={{ flex: 1 }}>
        {tab === 'home' ? (
          <HomeScreen
            onboardingPending={onboardingPending && !isTrainer}
            onOpenOnboarding={() => setShowOnboarding(true)}
            onGoToPrograms={() => setTab('programs')}
          />
        ) : (
          <ProgramsScreen isTrainer={isTrainer} />
        )}
      </View>

      {/* Tab bar: the 30% surface anchoring the bottom of every screen */}
      <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, space.sm) }]} accessibilityRole="tablist">
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => !t.soon && setTab(t.id)}
              disabled={t.soon}
              accessibilityRole="tab"
              accessibilityLabel={t.soon ? `${t.label}, coming soon` : t.label}
              accessibilityState={{ selected: active, disabled: !!t.soon }}
              style={styles.tabItem}
            >
              <View style={[styles.tabIcon, active && styles.tabIconActive]}>
                <Ionicons
                  name={active ? t.activeIcon : t.icon}
                  size={22}
                  color={t.soon ? palette.inkOnSurface : palette.ink}
                />
                {t.soon ? (
                  <View style={styles.soonPill}>
                    <AppText kind="caption" color={palette.ink} style={{ fontSize: 11, lineHeight: 13, fontWeight: '700' }}>
                      Soon
                    </AppText>
                  </View>
                ) : null}
              </View>
              <AppText
                kind="caption"
                color={t.soon ? palette.inkOnSurface : palette.ink}
                style={{ fontWeight: active ? '700' : '500' }}
                numberOfLines={1}
              >
                {t.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {showOnboarding ? (
        <OnboardingForm
          isModal
          onComplete={(data) => {
            setShowOnboarding(false);
            onOnboardingComplete(data);
          }}
          onSkip={() => {
            setShowOnboarding(false);
            onOnboardingSkip();
          }}
        />
      ) : null}

      <Sheet
        visible={showProfile}
        title="Profile"
        onClose={() => setShowProfile(false)}
        footer={<Button label="Sign out" icon="log-out-outline" variant="secondary" tone="danger" onPress={handleSignOut} style={{ flex: 1 }} />}
      >
        {[
          ['Name', user.name || '—'],
          ['Email', user.email || '—'],
          ['Account type', isTrainer ? 'Trainer' : 'Client'],
          ['Member since', formatAccountCreated(user.createdAt)],
        ].map(([label, value]) => (
          <View key={label} style={styles.profileRow}>
            <AppText kind="caption" color={palette.inkMuted}>
              {label}
            </AppText>
            <AppText kind="body">{value}</AppText>
          </View>
        ))}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: space.lg,
    paddingRight: space.xs,
    paddingBottom: space.xs,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: palette.surface,
    paddingTop: space.sm,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  tabItem: { flex: 1, alignItems: 'center', gap: 2, minHeight: 52, justifyContent: 'center' },
  tabIcon: {
    width: 56,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconActive: { backgroundColor: palette.accent },
  soonPill: {
    position: 'absolute',
    top: -6,
    right: -8,
    backgroundColor: palette.canvas,
    borderRadius: radius.pill,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  profileRow: {
    gap: 2,
    paddingBottom: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.line,
  },
});
