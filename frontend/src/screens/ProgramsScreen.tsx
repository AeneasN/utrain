import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';
import { ProgramListDTO } from '../types';
import { palette, radius, space } from '../theme/palette';
import { AppText, Banner, Button, EmptyState } from '../components/ui';
import ProgramBuilder from '../components/ProgramBuilder';
import CreateExerciseSheet from '../components/CreateExerciseSheet';

type Status = 'loading' | 'ready' | 'error';

/** Which sheet is open. `program: null` means a new program. */
type Editor = { kind: 'program'; program: ProgramListDTO | null; key: number } | { kind: 'exercise'; key: number } | null;

export default function ProgramsScreen({ isTrainer }: { isTrainer: boolean }) {
  const [programs, setPrograms] = useState<ProgramListDTO[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [switchingId, setSwitchingId] = useState<number | null>(null);
  const [editor, setEditor] = useState<Editor>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const load = useCallback(async () => {
    setStatus((s) => (s === 'ready' ? s : 'loading'));
    try {
      const list = await api.getPrograms();
      setPrograms(Array.isArray(list) ? list : []);
      setStatus('ready');
    } catch (e) {
      console.error('Error loading programs:', e);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const makeActive = async (program: ProgramListDTO) => {
    if (program.active || switchingId != null) return;
    setSwitchingId(program.id);
    setNotice(null);
    try {
      await api.setActiveProgram(program.id);
      await load();
      setNotice({ tone: 'success', message: `${program.name} is now your active program. Home shows its next day.` });
    } catch (e) {
      console.error('Error setting active program:', e);
      setNotice({ tone: 'error', message: `We couldn't make ${program.name} active. Check your connection and try again.` });
    } finally {
      setSwitchingId(null);
    }
  };

  const open = (next: Editor) => {
    setNotice(null);
    setEditor(next);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText kind="display" accessibilityRole="header">
          Programs
        </AppText>

        {notice ? <Banner tone={notice.tone} message={notice.message} /> : null}

        {status === 'loading' ? (
          <View style={{ paddingVertical: space.xxl, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={palette.ink} />
          </View>
        ) : null}

        {status === 'error' ? (
          <Banner
            tone="error"
            message="We couldn't load your programs. Check your connection and try again."
            actionLabel="Retry"
            onAction={load}
          />
        ) : null}

        {status === 'ready' && programs.length === 0 ? (
          <EmptyState
            icon="clipboard-outline"
            title="No programs yet"
            body="Build a program day by day. Make it active and Home will show you what to train each day."
          />
        ) : null}

        {status === 'ready'
          ? programs.map((p) => {
              const isActive = p.active === true;
              const switching = switchingId === p.id;
              return (
                <View key={p.id} style={[styles.programCard, isActive && styles.programCardActive]}>
                  <Pressable
                    onPress={() => open({ kind: 'program', program: p, key: Date.now() })}
                    accessibilityRole="button"
                    accessibilityLabel={`${p.name}, ${p.numberOfSessions} days${isActive ? ', active' : ''}`}
                    accessibilityHint="Opens the program to edit its days"
                    style={({ pressed }) => [styles.programMain, pressed && { opacity: 0.8 }]}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <AppText kind="headline">{p.name}</AppText>
                      <AppText kind="caption" color={isActive ? palette.inkMuted : palette.inkOnSurface}>
                        {`${p.numberOfSessions} ${p.numberOfSessions === 1 ? 'day' : 'days'}`}
                      </AppText>
                      {p.goal ? (
                        <AppText kind="body" color={isActive ? palette.inkMuted : palette.inkOnSurface} numberOfLines={2} style={{ marginTop: space.xs }}>
                          {p.goal}
                        </AppText>
                      ) : null}
                    </View>
                    {isActive ? (
                      <View style={styles.activeTag}>
                        <Ionicons name="checkmark-circle" size={18} color={palette.ink} />
                        <AppText kind="label">Active</AppText>
                      </View>
                    ) : null}
                    <Ionicons name="chevron-forward" size={20} color={palette.ink} />
                  </Pressable>
                  {!isActive ? (
                    <Pressable
                      onPress={() => makeActive(p)}
                      disabled={switchingId != null}
                      accessibilityRole="button"
                      accessibilityLabel={`Make ${p.name} active`}
                      hitSlop={4}
                      style={({ pressed }) => [styles.makeActive, pressed && { backgroundColor: palette.pressed }]}
                    >
                      {switching ? (
                        <ActivityIndicator size="small" color={palette.ink} />
                      ) : (
                        <AppText kind="label">Make active</AppText>
                      )}
                    </Pressable>
                  ) : null}
                </View>
              );
            })
          : null}
      </ScrollView>

      <View style={styles.actionBar}>
        {isTrainer ? (
          <Button
            label="New exercise"
            icon="add"
            variant="secondary"
            onPress={() => open({ kind: 'exercise', key: Date.now() })}
            style={{ flex: 1 }}
          />
        ) : null}
        <Button
          label="New program"
          icon="add"
          onPress={() => open({ kind: 'program', program: null, key: Date.now() })}
          style={{ flex: 1 }}
        />
      </View>

      {editor?.kind === 'program' ? (
        <ProgramBuilder
          key={editor.key}
          program={editor.program}
          onClose={() => setEditor(null)}
          onSaved={() => {
            const wasNew = editor.program == null;
            setEditor(null);
            setNotice({
              tone: 'success',
              message: wasNew
                ? 'Program created. Tap Make active to train it from Home.'
                : 'Changes saved.',
            });
            load();
          }}
        />
      ) : null}

      {editor?.kind === 'exercise' ? (
        <CreateExerciseSheet
          key={editor.key}
          onClose={() => setEditor(null)}
          onCreated={(name) => {
            setEditor(null);
            setNotice({ tone: 'success', message: `${name} was added to the exercise library.` });
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, paddingBottom: space.xxl, gap: space.md },
  programCard: { backgroundColor: palette.surface, borderRadius: radius.md, padding: space.lg, gap: space.md },
  programCardActive: { backgroundColor: palette.accent },
  programMain: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  activeTag: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: space.xs },
  makeActive: {
    minHeight: 44,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: palette.ink,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  actionBar: {
    flexDirection: 'row',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    paddingBottom: space.md,
  },
});
