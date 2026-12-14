import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../lib/api';
import { MuscleGroupDTO } from '../types';
import { palette, space } from '../theme/palette';
import { AppText, Banner, Button, Chip, Sheet } from './ui';

interface OnboardingFormProps {
  onComplete: (data: OnboardingData) => void;
  onSkip: () => void;
  /** Render as a sheet over the app instead of a full screen. */
  isModal?: boolean;
}

export interface OnboardingData {
  experienceLevel: 'novice' | 'intermediate' | 'experienced';
  goals: string[];
  exerciseExperience: string[];
  targetMuscleGroups: number[];
}

const EXPERIENCE_LEVELS = [
  { value: 'novice', label: 'Novice (0-1 years)' },
  { value: 'intermediate', label: 'Intermediate (1-2 years)' },
  { value: 'experienced', label: 'Experienced (2+ years)' },
] as const;

const GOALS = ['Build Size', 'Get Defined', 'Increase Health'] as const;

const EXERCISE_TYPES = [
  'Free Weights',
  'Cardio',
  'Running',
  'Machines',
  'Pilates',
  'Yoga',
  'Calisthenics',
  'Olympic Lifting',
] as const;

const MAX_TARGETS = 3;

function Question({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ gap: 2 }}>
        <AppText kind="headline" accessibilityRole="header">
          {title}
        </AppText>
        {hint ? (
          <AppText kind="caption" color={palette.inkMuted}>
            {hint}
          </AppText>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export default function OnboardingForm({ onComplete, onSkip, isModal = false }: OnboardingFormProps) {
  const insets = useSafeAreaInsets();
  const [experienceLevel, setExperienceLevel] = useState<OnboardingData['experienceLevel'] | null>(null);
  const [goals, setGoals] = useState<string[]>([]);
  const [exerciseExperience, setExerciseExperience] = useState<string[]>([]);
  const [targetMuscleGroups, setTargetMuscleGroups] = useState<number[]>([]);
  const [muscleGroups, setMuscleGroups] = useState<MuscleGroupDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [groupsError, setGroupsError] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMuscleGroups = async () => {
    setLoading(true);
    setGroupsError(false);
    try {
      setMuscleGroups(await api.getAllMuscleGroups());
    } catch (err) {
      console.error('Error loading muscle groups:', err);
      setGroupsError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMuscleGroups();
  }, []);

  const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  const toggleMuscleGroup = (id: number) =>
    setTargetMuscleGroups((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : prev.length < MAX_TARGETS ? [...prev, id] : prev
    );

  const handleSubmit = () => {
    if (!experienceLevel) return setError('Pick your experience level.');
    if (goals.length === 0) return setError('Pick at least one goal.');
    if (exerciseExperience.length === 0) return setError('Pick at least one kind of exercise you have done.');
    if (targetMuscleGroups.length === 0) return setError('Pick one to three target muscle groups.');
    setError(null);
    onComplete({ experienceLevel, goals, exerciseExperience, targetMuscleGroups });
  };

  const questions = (
    <>
      {!isModal ? (
        <View style={{ gap: space.xs }}>
          <AppText kind="display" accessibilityRole="header">
            Welcome
          </AppText>
          <AppText kind="body" color={palette.inkMuted}>
            Four quick questions about how you train. You can skip and finish later from Home.
          </AppText>
        </View>
      ) : null}

      <Question title="How experienced are you?">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {EXPERIENCE_LEVELS.map((level) => (
            <Chip
              key={level.value}
              label={level.label}
              selected={experienceLevel === level.value}
              onPress={() => setExperienceLevel(level.value)}
            />
          ))}
        </View>
      </Question>

      <Question title="What are your goals?" hint="Pick at least one.">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {GOALS.map((g) => (
            <Chip key={g} label={g} selected={goals.includes(g)} onPress={() => setGoals((p) => toggle(p, g))} />
          ))}
        </View>
      </Question>

      <Question title="What kinds of exercise have you done?" hint="Pick at least one.">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {EXERCISE_TYPES.map((t) => (
            <Chip
              key={t}
              label={t}
              selected={exerciseExperience.includes(t)}
              onPress={() => setExerciseExperience((p) => toggle(p, t))}
            />
          ))}
        </View>
      </Question>

      <Question title="Any target muscle groups?" hint={`Pick one to three (${targetMuscleGroups.length}/${MAX_TARGETS}).`}>
        {loading ? (
          <ActivityIndicator color={palette.ink} style={{ alignSelf: 'flex-start' }} />
        ) : groupsError ? (
          <Banner tone="error" message="We couldn't load muscle groups." actionLabel="Retry" onAction={loadMuscleGroups} />
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {muscleGroups.map((mg) => {
              const selected = targetMuscleGroups.includes(mg.id);
              return (
                <Chip
                  key={mg.id}
                  label={mg.name}
                  selected={selected}
                  disabled={!selected && targetMuscleGroups.length >= MAX_TARGETS}
                  onPress={() => toggleMuscleGroup(mg.id)}
                />
              );
            })}
          </View>
        )}
      </Question>

      {error ? <Banner tone="error" message={error} /> : null}
    </>
  );

  const actions = (
    <>
      <Button label="Fill it out later" variant="secondary" onPress={onSkip} style={{ flex: 1 }} />
      <Button label="Finish setup" onPress={handleSubmit} style={{ flex: 1 }} />
    </>
  );

  if (isModal) {
    return (
      <Sheet visible title="Set up your profile" onClose={onSkip} footer={actions}>
        {questions}
      </Sheet>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette.canvas }}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + space.xl }]}
      >
        {questions}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + space.md }]}>{actions}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: space.lg,
    gap: space.xl,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  footer: {
    flexDirection: 'row',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
});
