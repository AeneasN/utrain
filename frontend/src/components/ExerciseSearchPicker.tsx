import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';
import { EnumOptionDTO, Exercise, ExerciseSearchFilters, MuscleGroupDTO } from '../types';
import { useDebounce } from '../hooks/useDebounce';
import { palette, radius, space } from '../theme/palette';
import { AppText, Banner, Chip } from './ui';

interface ExerciseSearchPickerProps {
  /** IDs of exercises already selected for the current day. */
  selectedIds: number[];
  /** Add an exercise to, or remove it from, the current day. */
  onToggle: (exercise: Exercise) => void;
}

/** Single-select chip row that scrolls horizontally. Tapping the active chip clears it. */
function FilterChips({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: number; name: string }[];
  value: number | null;
  onChange: (next: number | null) => void;
}) {
  if (options.length === 0) return null;
  return (
    <View style={{ gap: space.xs }}>
      <AppText kind="caption" color={palette.inkMuted}>
        {label}
      </AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {options.map((opt) => {
          const active = value === opt.id;
          return <Chip key={opt.id} label={opt.name} selected={active} onPress={() => onChange(active ? null : opt.id)} />;
        })}
      </ScrollView>
    </View>
  );
}

export default function ExerciseSearchPicker({ selectedIds, onToggle }: ExerciseSearchPickerProps) {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);

  const [muscleGroupId, setMuscleGroupId] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState<number | null>(null);
  const [equipment, setEquipment] = useState<number | null>(null);
  const [movementPattern, setMovementPattern] = useState<number | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const [muscleGroups, setMuscleGroups] = useState<MuscleGroupDTO[]>([]);
  const [difficulties, setDifficulties] = useState<EnumOptionDTO[]>([]);
  const [equipmentOptions, setEquipmentOptions] = useState<EnumOptionDTO[]>([]);
  const [movementPatterns, setMovementPatterns] = useState<EnumOptionDTO[]>([]);

  const [results, setResults] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  // Load filter option lists once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [mg, diff, equip, mvmt] = await Promise.all([
          api.getAllMuscleGroups(),
          api.getAllDifficulties(),
          api.getAllEquipment(),
          api.getAllMovementPatterns(),
        ]);
        if (cancelled) return;
        setMuscleGroups(mg);
        setDifficulties(diff);
        setEquipmentOptions(equip);
        setMovementPatterns(mvmt);
      } catch (e) {
        // Filters are optional; failing to load them shouldn't block searching.
        console.warn('Failed to load exercise filter options', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Re-run the search whenever the debounced query or any filter changes.
  useEffect(() => {
    let cancelled = false;
    const filters: ExerciseSearchFilters = {
      search: debouncedQuery,
      muscleGroupId: muscleGroupId ?? undefined,
      difficulty: difficulty ?? undefined,
      equipment: equipment ?? undefined,
      movementPattern: movementPattern ?? undefined,
    };
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await api.searchExercises(filters);
        if (!cancelled) setResults(data);
      } catch (e) {
        if (!cancelled) setError("We couldn't load exercises. Check your connection and try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, muscleGroupId, difficulty, equipment, movementPattern, retryToken]);

  // id -> name maps so each result can show readable tags.
  const equipmentById = useMemo(() => new Map(equipmentOptions.map((o) => [o.id, o.name])), [equipmentOptions]);
  const difficultyById = useMemo(() => new Map(difficulties.map((o) => [o.id, o.name])), [difficulties]);
  const movementById = useMemo(() => new Map(movementPatterns.map((o) => [o.id, o.name])), [movementPatterns]);

  const activeFilterCount =
    (muscleGroupId != null ? 1 : 0) +
    (difficulty != null ? 1 : 0) +
    (equipment != null ? 1 : 0) +
    (movementPattern != null ? 1 : 0);

  const clearFilters = () => {
    setMuscleGroupId(null);
    setDifficulty(null);
    setEquipment(null);
    setMovementPattern(null);
  };

  return (
    <View style={{ gap: space.md }}>
      <View style={styles.search}>
        <Ionicons name="search" size={18} color={palette.inkMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search exercises by name"
          placeholderTextColor={palette.inkMuted}
          selectionColor={palette.ink}
          accessibilityLabel="Search exercises by name"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          style={styles.searchInput}
        />
      </View>

      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
        <Chip
          label={`Filters${activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}`}
          selected={showFilters || activeFilterCount > 0}
          onPress={() => setShowFilters((s) => !s)}
        />
        {activeFilterCount > 0 ? (
          <Pressable onPress={clearFilters} accessibilityRole="button" hitSlop={8} style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: space.sm }}>
            <AppText kind="label" style={{ textDecorationLine: 'underline' }}>
              Clear filters
            </AppText>
          </Pressable>
        ) : null}
      </View>

      {showFilters ? (
        <View style={{ gap: space.md }}>
          <FilterChips label="Muscle group" options={muscleGroups} value={muscleGroupId} onChange={setMuscleGroupId} />
          <FilterChips label="Equipment" options={equipmentOptions} value={equipment} onChange={setEquipment} />
          <FilterChips label="Difficulty" options={difficulties} value={difficulty} onChange={setDifficulty} />
          <FilterChips label="Movement pattern" options={movementPatterns} value={movementPattern} onChange={setMovementPattern} />
        </View>
      ) : null}

      {loading ? (
        <View style={{ padding: space.lg, alignItems: 'center' }}>
          <ActivityIndicator color={palette.ink} />
        </View>
      ) : error ? (
        <Banner tone="error" message={error} actionLabel="Retry" onAction={() => setRetryToken((t) => t + 1)} />
      ) : results.length === 0 ? (
        <AppText kind="body" color={palette.inkMuted} style={{ textAlign: 'center', padding: space.lg }}>
          No exercises match. Try a shorter name or fewer filters.
        </AppText>
      ) : (
        <View style={{ gap: space.sm }}>
          {results.map((exercise) => {
            const isSelected = selectedIds.includes(exercise.id);
            const tags = [
              exercise.equipment != null ? equipmentById.get(exercise.equipment) : null,
              exercise.difficulty != null ? difficultyById.get(exercise.difficulty) : null,
              exercise.movementPattern != null ? movementById.get(exercise.movementPattern) : null,
            ].filter(Boolean) as string[];

            return (
              <Pressable
                key={exercise.id}
                onPress={() => onToggle(exercise)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isSelected }}
                accessibilityLabel={exercise.name}
                accessibilityHint={isSelected ? 'Removes it from this day' : 'Adds it to this day'}
                style={({ pressed }) => [styles.result, isSelected && styles.resultSelected, pressed && { opacity: 0.85 }]}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText kind="headline">{exercise.name}</AppText>
                  {exercise.description ? (
                    <AppText kind="caption" color={isSelected ? palette.inkMuted : palette.inkOnSurface} numberOfLines={2}>
                      {exercise.description}
                    </AppText>
                  ) : null}
                  {tags.length > 0 ? (
                    <AppText kind="caption" color={isSelected ? palette.inkMuted : palette.inkOnSurface}>
                      {tags.join(' · ')}
                    </AppText>
                  ) : null}
                </View>
                <Ionicons name={isSelected ? 'checkmark-circle' : 'add-circle-outline'} size={26} color={palette.ink} />
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: palette.accent,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    minHeight: 48,
  },
  searchInput: { flex: 1, fontSize: 16, color: palette.ink, minHeight: 48 },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: palette.surface,
    borderRadius: radius.md,
    padding: space.md,
    minHeight: 56,
  },
  resultSelected: { backgroundColor: palette.accent },
});
