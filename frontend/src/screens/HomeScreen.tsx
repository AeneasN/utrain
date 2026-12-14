import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';
import { confirm } from '../lib/confirm';
import { ProgramListDTO, SessionDTO } from '../types';
import { palette, radius, space } from '../theme/palette';
import { AppText, Banner, Button, Card, EmptyState, IconName, SoonBadge, useReducedMotion } from '../components/ui';

type Status = 'loading' | 'ready' | 'noProgram' | 'error';

interface Props {
  onboardingPending: boolean;
  onOpenOnboarding: () => void;
  onGoToPrograms: () => void;
}

/** Features on the roadmap. Shown so users know they're coming, never tappable. */
const COMING_SOON: { icon: IconName; label: string }[] = [
  { icon: 'trending-up-outline', label: 'Track your progress' },
  { icon: 'restaurant-outline', label: "Today's menu" },
  { icon: 'people-outline', label: "See what's up" },
];

function dayTitle(session: SessionDTO) {
  return session.name?.trim() ? session.name.trim() : `Day ${session.orderNumber}`;
}

function formatPrescription(sets?: number, reps?: number, load?: number) {
  if (sets == null || reps == null) return null;
  const base = `${sets} × ${reps}`;
  return load != null && Number(load) > 0 ? `${base} @ ${Number(load)}` : base;
}

export default function HomeScreen({ onboardingPending, onOpenOnboarding, onGoToPrograms }: Props) {
  const [status, setStatus] = useState<Status>('loading');
  const [session, setSession] = useState<SessionDTO | null>(null);
  const [program, setProgram] = useState<ProgramListDTO | null>(null);
  const [done, setDone] = useState<Set<number>>(new Set());
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<string | null>(null);

  const reducedMotion = useReducedMotion();
  const reveal = useRef(new Animated.Value(0)).current;

  const load = useCallback(async (): Promise<SessionDTO | null> => {
    setStatus((s) => (s === 'ready' ? s : 'loading'));
    try {
      const [plan, programs] = await Promise.all([api.getTodaysPlan(), api.getPrograms()]);
      if (!plan.hasProgram || plan.session?.id == null) {
        setSession(null);
        setStatus('noProgram');
        return null;
      }
      const detail = await api.getSession(plan.session.id);
      const list = Array.isArray(programs) ? programs : [];
      setProgram(list.find((p) => p.id === detail.programId) ?? list.find((p) => p.active) ?? null);
      setSession(detail);
      setDone(new Set());
      setStatus('ready');
      return detail;
    } catch (e) {
      console.error("Error loading today's plan:", e);
      setStatus('error');
      return null;
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // The one authored motion moment: the "workout logged" note rises in.
  useEffect(() => {
    if (!celebration) return;
    reveal.setValue(0);
    Animated.timing(reveal, {
      toValue: 1,
      duration: reducedMotion ? 0 : 420,
      easing: Easing.out(Easing.exp),
      useNativeDriver: true,
    }).start();
  }, [celebration, reducedMotion, reveal]);

  const toggleDone = (instanceId: number) => {
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(instanceId)) next.delete(instanceId);
      else next.add(instanceId);
      return next;
    });
  };

  const handleFinish = async () => {
    if (!session || finishing) return;
    const title = dayTitle(session);
    const ok = await confirm('Finish workout?', `This logs ${title} and moves you on to the next day.`, 'Finish');
    if (!ok) return;
    setFinishing(true);
    setFinishError(null);
    try {
      await api.completeWorkoutSession(session.id);
      const next = await load();
      setCelebration(next ? `${title} logged. Up next: ${dayTitle(next)}.` : `${title} logged.`);
    } catch (e) {
      console.error('Error completing workout:', e);
      setFinishError("We couldn't log this workout. Check your connection and try again.");
    } finally {
      setFinishing(false);
    }
  };

  const exercises = [...(session?.exercises ?? [])].sort((a, b) => a.orderNumber - b.orderNumber);
  const total = program?.numberOfSessions;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.content}>
        {onboardingPending ? (
          <Card
            onPress={onOpenOnboarding}
            accessibilityLabel="Finish setting up your profile"
            style={styles.setupCard}
          >
            <Ionicons name="person-circle-outline" size={28} color={palette.ink} />
            <View style={{ flex: 1 }}>
              <AppText kind="label">Finish setting up your profile</AppText>
              <AppText kind="caption" color={palette.inkMuted}>
                Your experience, goals and target muscles.
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={20} color={palette.ink} />
          </Card>
        ) : null}

        {celebration ? (
          <Animated.View
            style={{
              opacity: reveal,
              transform: [{ translateY: reveal.interpolate({ inputRange: [0, 1], outputRange: [reducedMotion ? 0 : 12, 0] }) }],
            }}
          >
            <Banner tone="success" message={celebration} />
          </Animated.View>
        ) : null}

        {status === 'loading' ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={palette.ink} />
            <AppText kind="caption" color={palette.inkMuted}>
              Loading today's workout…
            </AppText>
          </View>
        ) : null}

        {status === 'error' ? (
          <Banner
            tone="error"
            message="We couldn't load today's workout. Check your connection and try again."
            actionLabel="Retry"
            onAction={load}
          />
        ) : null}

        {status === 'noProgram' ? (
          <EmptyState
            icon="barbell-outline"
            title="No active program"
            body="Create a program, or make one active, and today's workout will show up here."
          >
            <Button label="Go to programs" icon="list" onPress={onGoToPrograms} />
          </EmptyState>
        ) : null}

        {status === 'ready' && session ? (
          <>
            <View style={styles.hero}>
              <AppText kind="display" accessibilityRole="header">
                {dayTitle(session)}
              </AppText>
              <AppText kind="body" color={palette.inkMuted}>
                {`Day ${session.orderNumber}${total ? ` of ${total}` : ''}${program ? ` · ${program.name}` : ''}`}
              </AppText>
            </View>

            {exercises.length === 0 ? (
              <Card style={{ gap: space.sm }}>
                <AppText kind="headline">Nothing planned for this day</AppText>
                <AppText kind="body" color={palette.inkOnSurface}>
                  Add exercises to this day in Programs, or finish it to move on.
                </AppText>
                <Button label="Edit in Programs" variant="secondary" onPress={onGoToPrograms} style={{ marginTop: space.xs }} />
              </Card>
            ) : (
              <View style={{ gap: space.sm }}>
                <AppText kind="caption" color={palette.inkMuted} accessibilityLiveRegion="polite">
                  {`${done.size} of ${exercises.length} done · tap an exercise to tick it off`}
                </AppText>
                {exercises.map((ex) => {
                  const isDone = done.has(ex.exerciseInstanceId);
                  const name = ex.exerciseName ?? 'Unnamed exercise';
                  const rx = formatPrescription(ex.sets, ex.reps, ex.load);
                  return (
                    <Card
                      key={ex.exerciseInstanceId}
                      onPress={() => toggleDone(ex.exerciseInstanceId)}
                      selected={isDone}
                      accessibilityLabel={`${name}${rx ? `, ${rx}` : ''}${isDone ? ', done' : ''}`}
                      accessibilityHint={isDone ? 'Marks it not done' : 'Marks it done'}
                      style={[styles.exerciseRow, isDone && styles.exerciseDone]}
                    >
                      <Ionicons
                        name={isDone ? 'checkmark-circle' : 'ellipse-outline'}
                        size={26}
                        color={palette.ink}
                      />
                      <View style={{ flex: 1, gap: 2 }}>
                        <AppText kind="headline">{name}</AppText>
                        {ex.exerciseDescription ? (
                          <AppText kind="caption" color={isDone ? palette.inkMuted : palette.inkOnSurface} numberOfLines={2}>
                            {ex.exerciseDescription}
                          </AppText>
                        ) : null}
                      </View>
                      {rx ? <AppText kind="metric">{rx}</AppText> : null}
                    </Card>
                  );
                })}
              </View>
            )}
          </>
        ) : null}

        <View style={styles.soonSection}>
          <AppText kind="label" color={palette.inkMuted}>
            Coming soon
          </AppText>
          {COMING_SOON.map((item) => (
            <View key={item.label} style={styles.soonRow} accessible accessibilityLabel={`${item.label}, coming soon`}>
              <Ionicons name={item.icon} size={20} color={palette.inkMuted} />
              <AppText kind="body" color={palette.inkMuted} style={{ flex: 1 }}>
                {item.label}
              </AppText>
              <SoonBadge />
            </View>
          ))}
        </View>
      </ScrollView>

      {status === 'ready' && session ? (
        <View style={styles.finishBar}>
          {finishError ? <Banner tone="error" message={finishError} /> : null}
          <Button
            label="Finish workout"
            icon="checkmark-done"
            onPress={handleFinish}
            loading={finishing}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: space.lg,
    paddingBottom: space.xxl,
    gap: space.lg,
  },
  setupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: palette.outline,
    paddingVertical: space.md,
  },
  center: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxl },
  hero: { gap: space.xs, paddingTop: space.sm },
  exerciseRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64 },
  exerciseDone: { backgroundColor: palette.accent },
  soonSection: {
    marginTop: space.md,
    gap: space.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.line,
    paddingTop: space.lg,
  },
  soonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 40,
    borderRadius: radius.sm,
  },
  finishBar: {
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    paddingBottom: space.md,
    gap: space.sm,
  },
});
