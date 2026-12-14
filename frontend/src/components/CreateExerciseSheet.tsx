import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { api } from '../lib/api';
import { confirm } from '../lib/confirm';
import { MuscleGroupDTO } from '../types';
import { palette, space } from '../theme/palette';
import { AppText, Banner, Button, Chip, Field, Sheet } from './ui';

/** Trainers add exercises to the shared library. */
export default function CreateExerciseSheet({ onClose, onCreated }: { onClose: () => void; onCreated: (name: string) => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [primary, setPrimary] = useState<number[]>([]);
  const [secondary, setSecondary] = useState<number[]>([]);
  const [muscleGroups, setMuscleGroups] = useState<MuscleGroupDTO[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [groupsError, setGroupsError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadGroups = async () => {
    setLoadingGroups(true);
    setGroupsError(false);
    try {
      setMuscleGroups(await api.getAllMuscleGroups());
    } catch (e) {
      console.error('Error loading muscle groups:', e);
      setGroupsError(true);
    } finally {
      setLoadingGroups(false);
    }
  };

  useEffect(() => {
    loadGroups();
  }, []);

  const dirty = name.trim() !== '' || description.trim() !== '' || primary.length > 0 || secondary.length > 0;

  const requestClose = async () => {
    if (saving) return;
    if (dirty && !(await confirm('Discard this exercise?', "It won't be added to the library.", 'Discard', { destructive: true }))) {
      return;
    }
    onClose();
  };

  const toggle = (list: number[], id: number) => (list.includes(id) ? list.filter((g) => g !== id) : [...list, id]);

  const submit = async () => {
    if (!name.trim()) {
      setNameError('Give the exercise a name.');
      return;
    }
    setNameError(null);
    if (primary.length === 0) {
      setError('Pick at least one primary muscle group.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.createExercise({
        name: name.trim(),
        description: description.trim() || undefined,
        primaryMuscleGroupIds: primary,
        secondaryMuscleGroupIds: secondary.length > 0 ? secondary : undefined,
      });
      onCreated(name.trim());
    } catch (e) {
      console.error('Error creating exercise:', e);
      setError("We couldn't create the exercise. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const groupPicker = (selected: number[], onToggle: (id: number) => void, disabledIds: number[] = []) =>
    loadingGroups ? (
      <ActivityIndicator color={palette.ink} style={{ alignSelf: 'flex-start' }} />
    ) : groupsError ? (
      <Banner tone="error" message="We couldn't load muscle groups." actionLabel="Retry" onAction={loadGroups} />
    ) : (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {muscleGroups.map((mg) => (
          <Chip
            key={mg.id}
            label={mg.name}
            selected={selected.includes(mg.id)}
            disabled={saving || disabledIds.includes(mg.id)}
            onPress={() => onToggle(mg.id)}
          />
        ))}
      </View>
    );

  return (
    <Sheet
      visible
      title="New exercise"
      onClose={requestClose}
      footer={
        <>
          <Button label="Cancel" variant="secondary" onPress={requestClose} style={{ flex: 1 }} disabled={saving} />
          <Button label="Add to library" onPress={submit} loading={saving} style={{ flex: 1 }} />
        </>
      }
    >
      <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Bench press" error={nameError} />
      <Field
        label="Description (optional)"
        value={description}
        onChangeText={setDescription}
        placeholder="e.g. Chest exercise using a barbell"
        multiline
      />
      <View style={{ gap: space.sm }}>
        <AppText kind="label">Primary muscle groups</AppText>
        <AppText kind="caption" color={palette.inkMuted}>
          Pick at least one.
        </AppText>
        {groupPicker(primary, (id) => {
          setPrimary((p) => toggle(p, id));
          setSecondary((s) => s.filter((g) => g !== id));
        })}
      </View>
      <View style={{ gap: space.sm }}>
        <AppText kind="label">Secondary muscle groups (optional)</AppText>
        {groupPicker(secondary, (id) => setSecondary((s) => toggle(s, id)), primary)}
      </View>
      {error ? <Banner tone="error" message={error} /> : null}
    </Sheet>
  );
}
