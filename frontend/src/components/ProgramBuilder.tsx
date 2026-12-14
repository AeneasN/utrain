import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { api } from '../lib/api';
import { confirm } from '../lib/confirm';
import { Exercise, ExerciseInfoDTO, ProgramListDTO, SessionDTO } from '../types';
import { palette, radius, space } from '../theme/palette';
import { AppText, Banner, Button, Field, IconButton, Sheet, Stepper } from './ui';
import ExerciseSearchPicker from './ExerciseSearchPicker';

/** One exercise as prescribed for a day. `load` stays text while editing. */
interface Item {
  exerciseId: number;
  name: string;
  sets: number;
  reps: number;
  load: string;
}

interface Day {
  sessionId?: number;
  name: string;
  items: Item[];
}

const DEFAULT_SETS = 3;
const DEFAULT_REPS = 10;
const MAX_DAYS = 14;

const parseLoad = (load: string) => {
  const n = parseFloat(load.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const dayLabel = (day: Day, index: number) => (day.name?.trim() ? day.name.trim() : `Day ${index + 1}`);

const byOrder = <T extends { orderNumber: number }>(list: T[]) => [...list].sort((a, b) => a.orderNumber - b.orderNumber);

/**
 * Make one session on the server hold exactly `items`. Instances that already
 * match (same exercise, sets, reps and load) are kept; the rest are removed or
 * added. Returns the names of exercises that failed, so a retry can pick them up.
 */
async function syncDay(sessionId: number, items: Item[]): Promise<string[]> {
  const server = await api.getSession(sessionId);
  const existing = server.exercises ?? [];
  const unmatched = items.map((it) => ({ ...it, loadNum: parseLoad(it.load) }));
  const failures: string[] = [];

  for (const ex of existing) {
    const idx = unmatched.findIndex(
      (d) =>
        d.exerciseId === ex.exerciseId &&
        d.sets === (ex.sets ?? DEFAULT_SETS) &&
        d.reps === (ex.reps ?? DEFAULT_REPS) &&
        d.loadNum === Number(ex.load ?? 0)
    );
    if (idx >= 0) {
      unmatched.splice(idx, 1);
      continue;
    }
    try {
      await api.deleteExerciseFromSession(sessionId, ex.exerciseInstanceId);
    } catch {
      failures.push(ex.exerciseName ?? 'An exercise');
    }
  }

  for (const d of unmatched) {
    try {
      await api.addExerciseToSession(sessionId, {
        exerciseId: d.exerciseId,
        sets: d.sets,
        reps: d.reps,
        load: d.loadNum,
      });
    } catch {
      failures.push(d.name);
    }
  }
  return failures;
}

export default function ProgramBuilder({
  program,
  onClose,
  onSaved,
}: {
  /** Pass a program to edit it; omit to create a new one. */
  program?: ProgramListDTO | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = program != null;

  const [step, setStep] = useState<'details' | 'days'>('details');
  const [bootstrapping, setBootstrapping] = useState(isEdit);
  const [name, setName] = useState(program?.name ?? '');
  const [dayCount, setDayCount] = useState(program?.numberOfSessions ?? 3);
  const [goal, setGoal] = useState(program?.goal ?? '');
  const [days, setDays] = useState<Day[]>([]);
  const [activeDay, setActiveDay] = useState(0);
  /** Set once the program exists on the server (edit mode, or after a create). */
  const [programId, setProgramId] = useState<number | null>(program?.id ?? null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!program) return;
    let cancelled = false;
    (async () => {
      try {
        const sessions = byOrder(((await api.getSessionsByProgramId(program.id)) as SessionDTO[]) ?? []);
        const details = await Promise.all(sessions.map((s) => api.getSession(s.id)));
        if (cancelled) return;
        setDays(
          details.map((d) => ({
            sessionId: d.id,
            name: d.name,
            items: byOrder<ExerciseInfoDTO>(d.exercises ?? []).map((e) => ({
              exerciseId: e.exerciseId,
              name: e.exerciseName ?? 'Unnamed exercise',
              sets: e.sets ?? DEFAULT_SETS,
              reps: e.reps ?? DEFAULT_REPS,
              load: e.load != null && Number(e.load) > 0 ? String(e.load) : '',
            })),
          }))
        );
        setDayCount(details.length);
      } catch (e) {
        console.error('Error loading program for editing:', e);
        if (!cancelled) setError("We couldn't load this program. Close it and try again.");
      } finally {
        if (!cancelled) setBootstrapping(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [program]);

  const touch = () => setDirty(true);

  const requestClose = async () => {
    if (saving) return;
    if (dirty) {
      const discard = await confirm(
        'Discard changes?',
        isEdit ? "Your changes to this program won't be saved." : "This program won't be created.",
        'Discard',
        { destructive: true }
      );
      if (!discard) return;
    }
    onClose();
  };

  const goToDays = () => {
    if (!name.trim()) {
      setNameError('Give the program a name.');
      return;
    }
    setNameError(null);
    if (!isEdit && programId == null) {
      // Resize the day list to match the chosen count, keeping work already done.
      setDays((prev) =>
        Array.from({ length: dayCount }, (_, i) => prev[i] ?? { name: `Day ${i + 1}`, items: [] })
      );
      setActiveDay((i) => Math.min(i, dayCount - 1));
    }
    setStep('days');
  };

  const updateItems = (dayIndex: number, fn: (items: Item[]) => Item[]) => {
    touch();
    setDays((prev) => prev.map((d, i) => (i === dayIndex ? { ...d, items: fn(d.items) } : d)));
  };

  const toggleExercise = (exercise: Exercise) => {
    updateItems(activeDay, (items) =>
      items.some((it) => it.exerciseId === exercise.id)
        ? items.filter((it) => it.exerciseId !== exercise.id)
        : [...items, { exerciseId: exercise.id, name: exercise.name, sets: DEFAULT_SETS, reps: DEFAULT_REPS, load: '' }]
    );
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      let pid = programId;
      let current = days;

      if (pid == null) {
        // The program is only created now, so cancelling earlier never leaves an empty one behind.
        const created = await api.createProgram({ name: name.trim(), numberOfDays: days.length, goal });
        if (!created?.id) throw new Error('Program was created but no ID was returned');
        pid = created.id;
        setProgramId(pid);
        const sessions = byOrder(((await api.getSessionsByProgramId(pid)) as SessionDTO[]) ?? []);
        current = days.map((d, i) => ({ ...d, sessionId: sessions[i]?.id }));
        setDays(current);
      } else if (goal !== (program?.goal ?? '')) {
        await api.updateProgram(pid, { goal });
      }

      const failures: string[] = [];
      for (const day of current) {
        if (day.sessionId == null) {
          failures.push(...day.items.map((it) => it.name));
          continue;
        }
        failures.push(...(await syncDay(day.sessionId, day.items)));
      }

      if (failures.length > 0) {
        const list = failures.slice(0, 3).join(', ') + (failures.length > 3 ? ` and ${failures.length - 3} more` : '');
        setError(
          `The program is saved, but ${failures.length === 1 ? 'one exercise' : `${failures.length} exercises`} didn't save (${list}). Tap Save again to retry.`
        );
        return;
      }
      onSaved();
    } catch (e) {
      console.error('Error saving program:', e);
      setError("We couldn't save the program. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const title = isEdit ? 'Edit program' : 'New program';

  if (bootstrapping) {
    return (
      <Sheet visible title={title} onClose={onClose}>
        <View style={{ alignItems: 'center', paddingVertical: space.xxl, gap: space.sm }}>
          <ActivityIndicator size="large" color={palette.ink} />
          <AppText kind="caption" color={palette.inkMuted}>
            Loading program…
          </AppText>
        </View>
      </Sheet>
    );
  }

  if (step === 'details') {
    return (
      <Sheet
        visible
        title={title}
        onClose={requestClose}
        footer={
          <>
            <Button label="Cancel" variant="secondary" onPress={requestClose} style={{ flex: 1 }} />
            <Button label="Next" icon="arrow-forward" onPress={goToDays} style={{ flex: 1 }} disabled={days.length === 0 && isEdit} />
          </>
        }
      >
        {error ? <Banner tone="error" message={error} /> : null}
        <Field
          label="Program name"
          value={name}
          onChangeText={(t) => {
            touch();
            setName(t);
          }}
          placeholder="e.g. 12-week strength"
          error={nameError}
          locked={isEdit}
          returnKeyType="next"
        />
        {isEdit ? null : (
          <View style={{ gap: space.xs }}>
            <AppText kind="label">Days in the program</AppText>
            <AppText kind="caption" color={palette.inkMuted}>
              Each day is one workout. Today's plan moves through them in order, then starts again.
            </AppText>
            <View style={{ alignSelf: 'flex-start', marginTop: space.xs }}>
              <Stepper
                label="Days"
                value={dayCount}
                min={1}
                max={MAX_DAYS}
                onChange={(n) => {
                  touch();
                  setDayCount(n);
                }}
              />
            </View>
          </View>
        )}
        {isEdit ? (
          <AppText kind="caption" color={palette.inkMuted}>
            {`${dayCount} days. A program's name and number of days can't be changed after it's created.`}
          </AppText>
        ) : null}
        <Field
          label="Goal (optional)"
          hint="What you want to achieve with this program."
          value={goal}
          onChangeText={(t) => {
            touch();
            setGoal(t.slice(0, 2000));
          }}
          placeholder="e.g. Build endurance for a half marathon in the fall"
          multiline
        />
      </Sheet>
    );
  }

  const day = days[activeDay];

  return (
    <Sheet
      visible
      title={name.trim() || title}
      onClose={requestClose}
      footer={
        <>
          <Button label="Back" variant="secondary" onPress={() => setStep('details')} style={{ flex: 1 }} disabled={saving} />
          <Button label={isEdit ? 'Save changes' : 'Save program'} onPress={save} loading={saving} style={{ flex: 1 }} />
        </>
      }
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: space.sm }}
        accessibilityRole="tablist"
      >
        {days.map((d, i) => {
          const active = i === activeDay;
          return (
            <Pressable
              key={d.sessionId ?? i}
              onPress={() => setActiveDay(i)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${dayLabel(d, i)}, ${d.items.length} ${d.items.length === 1 ? 'exercise' : 'exercises'}`}
              style={({ pressed }) => [styles.dayTab, active && styles.dayTabActive, pressed && { opacity: 0.85 }]}
            >
              <AppText kind="label">{dayLabel(d, i)}</AppText>
              <View style={[styles.count, active && { backgroundColor: palette.canvas }]}>
                <AppText kind="caption" style={{ fontVariant: ['tabular-nums'] }}>
                  {d.items.length}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {error ? <Banner tone="error" message={error} /> : null}

      {day ? (
        <View style={{ gap: space.sm }}>

          {day.items.length === 0 ? (
            <AppText kind="body" color={palette.inkMuted}>
              No exercises yet. Add some from the list below.
            </AppText>
          ) : (
            day.items.map((it, idx) => (
              <View key={`${it.exerciseId}-${idx}`} style={styles.item}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <AppText kind="headline" style={{ flex: 1 }}>
                    {it.name}
                  </AppText>
                  <IconButton
                    icon="close"
                    label={`Remove ${it.name}`}
                    onPress={() => updateItems(activeDay, (items) => items.filter((_, j) => j !== idx))}
                  />
                </View>
                <View style={styles.rxRow}>
                  <Stepper
                    label="Sets"
                    value={it.sets}
                    min={1}
                    max={20}
                    onChange={(n) => updateItems(activeDay, (items) => items.map((x, j) => (j === idx ? { ...x, sets: n } : x)))}
                  />
                  <Stepper
                    label="Reps"
                    value={it.reps}
                    min={1}
                    max={100}
                    onChange={(n) => updateItems(activeDay, (items) => items.map((x, j) => (j === idx ? { ...x, reps: n } : x)))}
                  />
                  <View style={{ gap: 2 }}>
                    <AppText kind="caption" color={palette.inkOnSurface}>
                      Load
                    </AppText>
                    <TextInput
                      value={it.load}
                      onChangeText={(t) =>
                        updateItems(activeDay, (items) =>
                          items.map((x, j) => (j === idx ? { ...x, load: t.replace(/[^0-9.,]/g, '') } : x))
                        )
                      }
                      placeholder="—"
                      placeholderTextColor={palette.inkMuted}
                      keyboardType="decimal-pad"
                      accessibilityLabel={`Load for ${it.name}`}
                      selectionColor={palette.ink}
                      style={styles.loadInput}
                    />
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      ) : null}

      <View style={{ gap: space.sm, marginTop: space.sm }}>
        <AppText kind="headline" accessibilityRole="header">
          Add exercises
        </AppText>
        <ExerciseSearchPicker selectedIds={day ? day.items.map((it) => it.exerciseId) : []} onToggle={toggleExercise} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  dayTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 44,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    backgroundColor: palette.surface,
  },
  dayTabActive: { backgroundColor: palette.accent },
  count: {
    minWidth: 22,
    paddingHorizontal: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
  },
  item: {
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    paddingLeft: space.md,
    paddingRight: space.xs,
    paddingTop: space.xs,
    paddingBottom: space.md,
    gap: space.xs,
  },
  rxRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: space.md },
  loadInput: {
    width: 84,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: palette.accent,
    paddingHorizontal: space.md,
    fontSize: 17,
    fontWeight: '700',
    color: palette.ink,
    textAlign: 'center',
  },
});
