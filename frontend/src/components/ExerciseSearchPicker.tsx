import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, ActivityIndicator } from 'react-native';
import { YStack, XStack, Text, Button, Input } from 'tamagui';
import { api } from '../lib/api';
import { EnumOptionDTO, Exercise, ExerciseSearchFilters, MuscleGroupDTO } from '../types';
import { useDebounce } from '../hooks/useDebounce';

const ACCENT = '#FF6E6E';
const ACCENT_BORDER = '#FF2F00';

interface ExerciseSearchPickerProps {
  /** IDs of exercises already selected for the current day. */
  selectedIds: number[];
  /** Toggle an exercise into/out of the current day. */
  onToggle: (exerciseId: number) => void;
}

/** Single-select chip row that horizontally scrolls. Tapping the active chip clears it. */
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
    <YStack gap="$1.5">
      <Text fontSize="$2" color="$color11" fontWeight="600">
        {label}
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <XStack gap="$2" paddingRight="$2">
          {options.map((opt) => {
            const active = value === opt.id;
            return (
              <Button
                key={opt.id}
                size="$2"
                backgroundColor={active ? ACCENT : 'white'}
                borderWidth={1}
                borderColor={active ? ACCENT_BORDER : '$borderColor'}
                onPress={() => onChange(active ? null : opt.id)}
              >
                <Text fontSize="$2" color="black" fontWeight={active ? '600' : '400'}>
                  {opt.name}
                </Text>
              </Button>
            );
          })}
        </XStack>
      </ScrollView>
    </YStack>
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
        if (!cancelled) {
          setError("We couldn't load exercises. Check your connection and try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, muscleGroupId, difficulty, equipment, movementPattern]);

  // id -> name maps so each result can show readable tags.
  const equipmentById = useMemo(
    () => new Map(equipmentOptions.map((o) => [o.id, o.name])),
    [equipmentOptions]
  );
  const difficultyById = useMemo(
    () => new Map(difficulties.map((o) => [o.id, o.name])),
    [difficulties]
  );
  const movementById = useMemo(
    () => new Map(movementPatterns.map((o) => [o.id, o.name])),
    [movementPatterns]
  );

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
    <YStack gap="$3">
      {/* Name search — updates results as you type */}
      <Input
        value={query}
        onChangeText={setQuery}
        placeholder="Search exercises by name…"
        borderColor="$borderColor"
        color="black"
        backgroundColor="white"
        autoCapitalize="none"
        autoCorrect={false}
      />

      <XStack gap="$2" alignItems="center">
        <Button
          size="$2"
          backgroundColor={showFilters || activeFilterCount > 0 ? ACCENT : 'white'}
          borderWidth={1}
          borderColor={showFilters || activeFilterCount > 0 ? ACCENT_BORDER : '$borderColor'}
          onPress={() => setShowFilters((s) => !s)}
        >
          <Text fontSize="$2" color="black" fontWeight="600">
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Text>
        </Button>
        {activeFilterCount > 0 && (
          <Button size="$2" unstyled onPress={clearFilters} paddingHorizontal="$2">
            <Text fontSize="$2" color={ACCENT_BORDER} fontWeight="600">
              Clear
            </Text>
          </Button>
        )}
      </XStack>

      {showFilters && (
        <YStack gap="$3" padding="$3" backgroundColor="$background" borderRadius="$4">
          <FilterChips label="Muscle group" options={muscleGroups} value={muscleGroupId} onChange={setMuscleGroupId} />
          <FilterChips label="Equipment" options={equipmentOptions} value={equipment} onChange={setEquipment} />
          <FilterChips label="Difficulty" options={difficulties} value={difficulty} onChange={setDifficulty} />
          <FilterChips label="Movement pattern" options={movementPatterns} value={movementPattern} onChange={setMovementPattern} />
        </YStack>
      )}

      {/* Results */}
      {loading ? (
        <XStack padding="$4" justifyContent="center">
          <ActivityIndicator color={ACCENT_BORDER} />
        </XStack>
      ) : error ? (
        <Text fontSize="$3" color="red" textAlign="center" padding="$2">
          {error}
        </Text>
      ) : results.length === 0 ? (
        <Text fontSize="$3" color="$color11" textAlign="center" padding="$4">
          No exercises match your search.
        </Text>
      ) : (
        <YStack gap="$2">
          {results.map((exercise) => {
            const isSelected = selectedIds.includes(exercise.id);
            const tags = [
              exercise.equipment != null ? equipmentById.get(exercise.equipment) : null,
              exercise.difficulty != null ? difficultyById.get(exercise.difficulty) : null,
              exercise.movementPattern != null ? movementById.get(exercise.movementPattern) : null,
            ].filter(Boolean) as string[];

            return (
              <Button
                key={exercise.id}
                size="$4"
                height="auto"
                paddingVertical="$3"
                backgroundColor={isSelected ? ACCENT : 'white'}
                borderWidth={4}
                borderColor={isSelected ? ACCENT_BORDER : 'transparent'}
                onPress={() => onToggle(exercise.id)}
              >
                <YStack alignItems="flex-start" gap="$1" width="100%">
                  <Text fontSize="$4" fontWeight={isSelected ? '600' : '400'} color="black">
                    {exercise.name}
                  </Text>
                  {exercise.description ? (
                    <Text fontSize="$3" color="black" opacity={0.7}>
                      {exercise.description}
                    </Text>
                  ) : null}
                  {tags.length > 0 ? (
                    <Text fontSize="$2" color="$color11">
                      {tags.join('  •  ')}
                    </Text>
                  ) : null}
                </YStack>
              </Button>
            );
          })}
        </YStack>
      )}
    </YStack>
  );
}
