import React, { useState } from 'react';
import { YStack, XStack, Text, Button, ScrollView } from 'tamagui';
import { api } from '../lib/api';
import { MuscleGroupDTO } from '../types';

interface OnboardingFormProps {
  onComplete: (data: OnboardingData) => void;
  onSkip: () => void;
  isModal?: boolean; // If true, render as modal overlay; if false, render as full screen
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

const GOALS = [
  'Build Size',
  'Get Defined',
  'Increase Health',
] as const;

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

export default function OnboardingForm({ onComplete, onSkip, isModal = false }: OnboardingFormProps) {
  const [experienceLevel, setExperienceLevel] = useState<'novice' | 'intermediate' | 'experienced' | null>(null);
  const [goals, setGoals] = useState<string[]>([]);
  const [exerciseExperience, setExerciseExperience] = useState<string[]>([]);
  const [targetMuscleGroups, setTargetMuscleGroups] = useState<number[]>([]);
  const [muscleGroups, setMuscleGroups] = useState<MuscleGroupDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    loadMuscleGroups();
  }, []);

  const loadMuscleGroups = async () => {
    try {
      const groups = await api.getAllMuscleGroups();
      setMuscleGroups(groups);
    } catch (err) {
      console.error('Error loading muscle groups:', err);
      setError('Failed to load muscle groups');
    } finally {
      setLoading(false);
    }
  };

  const toggleGoal = (goal: string) => {
    setGoals(prev =>
      prev.includes(goal) ? prev.filter(g => g !== goal) : [...prev, goal]
    );
  };

  const toggleExerciseType = (type: string) => {
    setExerciseExperience(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  const toggleMuscleGroup = (groupId: number) => {
    setTargetMuscleGroups(prev => {
      if (prev.includes(groupId)) {
        return prev.filter(id => id !== groupId);
      } else if (prev.length < 3) {
        return [...prev, groupId];
      }
      return prev; // Max 3 selected
    });
  };

  const handleSubmit = () => {
    // Validation
    if (!experienceLevel) {
      setError('Please select your experience level');
      return;
    }
    if (goals.length === 0) {
      setError('Please select at least one goal');
      return;
    }
    if (exerciseExperience.length === 0) {
      setError('Please select at least one exercise type you have experience with');
      return;
    }
    if (targetMuscleGroups.length === 0 || targetMuscleGroups.length > 3) {
      setError('Please select 1-3 target muscle groups');
      return;
    }

    setError(null);
    const data: OnboardingData = {
      experienceLevel,
      goals,
      exerciseExperience,
      targetMuscleGroups,
    };
    onComplete(data);
  };

  const formContent = (
    <YStack 
      flex={1} 
      padding="$3" 
      gap="$3" 
      maxWidth={800} 
      alignSelf="center" 
      width="100%"
      backgroundColor={isModal ? "white" : "$background"}
      borderRadius={isModal ? "$4" : 0}
      margin={isModal ? "$4" : 0}
      maxHeight={isModal ? "90%" : "100%"}
    >
      <YStack gap="$1" alignItems="center" marginBottom="$2">
        <Text fontSize="$7" fontWeight="bold" color="black">
          Welcome!
        </Text>
        <Text fontSize="$4" color="black" textAlign="center">
          Let's get to know you better to personalize your experience
        </Text>
      </YStack>

        {/* Experience Level */}
        <YStack gap="$2">
          <Text fontSize="$5" fontWeight="600" color="black">
            Describe your experience level with exercise?
          </Text>
          <YStack gap="$1.5">
            {EXPERIENCE_LEVELS.map((level) => (
              <Button
                key={level.value}
                size="$4"
                backgroundColor={experienceLevel === level.value ? '#FF6E6E' : 'white'}
                onPress={() => setExperienceLevel(level.value)}
                borderWidth={4}
                borderColor={experienceLevel === level.value ? '#FF2F00' : 'transparent'}
              >
                <Text fontSize="$3" fontWeight={experienceLevel === level.value ? '600' : '400'} color="black">
                  {level.label}
                </Text>
              </Button>
            ))}
          </YStack>
        </YStack>

        {/* Goals */}
        <YStack gap="$2">
          <Text fontSize="$5" fontWeight="600" color="black">
            What are your goals? (Select at least 1)
          </Text>
          <XStack flexWrap="wrap" gap="$1.5">
            {GOALS.map((goal) => {
              const isSelected = goals.includes(goal);
              return (
                <Button
                  key={goal}
                  size="$3"
                  backgroundColor={isSelected ? '#FF6E6E' : 'white'}
                  onPress={() => toggleGoal(goal)}
                  borderWidth={4}
                  borderColor={isSelected ? '#FF2F00' : 'transparent'}
                >
                  <Text fontSize="$3" fontWeight={isSelected ? '600' : '400'} color="black">
                    {goal}
                  </Text>
                </Button>
              );
            })}
          </XStack>
        </YStack>

        {/* Exercise Experience */}
        <YStack gap="$2">
          <Text fontSize="$5" fontWeight="600" color="black">
            With what kinds of exercise do you have experience? (Select at least 1)
          </Text>
          <XStack flexWrap="wrap" gap="$1.5">
            {EXERCISE_TYPES.map((type) => {
              const isSelected = exerciseExperience.includes(type);
              return (
                <Button
                  key={type}
                  size="$3"
                  backgroundColor={isSelected ? '#FF6E6E' : 'white'}
                  onPress={() => toggleExerciseType(type)}
                  borderWidth={4}
                  borderColor={isSelected ? '#FF2F00' : 'transparent'}
                >
                  <Text fontSize="$3" fontWeight={isSelected ? '600' : '400'} color="black">
                    {type}
                  </Text>
                </Button>
              );
            })}
          </XStack>
        </YStack>

        {/* Target Muscle Groups */}
        <YStack gap="$2">
          <Text fontSize="$5" fontWeight="600" color="black">
            Do you have any target muscle groups? (Select 1-3)
          </Text>
          {loading ? (
            <Text fontSize="$3" color="black">Loading muscle groups...</Text>
          ) : (
            <XStack flexWrap="wrap" gap="$1.5">
              {muscleGroups.map((mg) => {
                const isSelected = targetMuscleGroups.includes(mg.id);
                const isDisabled = !isSelected && targetMuscleGroups.length >= 3;
                return (
                  <Button
                    key={mg.id}
                    size="$3"
                    backgroundColor={isSelected ? '#FF6E6E' : 'white'}
                    onPress={() => toggleMuscleGroup(mg.id)}
                    disabled={isDisabled}
                    borderWidth={4}
                    borderColor={isSelected ? '#FF2F00' : 'transparent'}
                    opacity={isDisabled ? 0.5 : 1}
                  >
                    <Text fontSize="$3" fontWeight={isSelected ? '600' : '400'} color="black">
                      {mg.name}
                    </Text>
                  </Button>
                );
              })}
            </XStack>
          )}
        </YStack>

        {error && (
          <Text fontSize="$3" color="red" textAlign="center" marginTop="$1">
            {error}
          </Text>
        )}

        <XStack gap="$2" marginTop="$2">
          <Button
            size="$4"
            backgroundColor="white"
            borderWidth={1}
            borderColor="$borderColor"
            onPress={onSkip}
            flex={1}
          >
            <Text fontSize="$4" fontWeight="600" color="black">
              Fill it out later
            </Text>
          </Button>
          <Button
            size="$4"
            backgroundColor="#FF6E6E"
            onPress={handleSubmit}
            borderWidth={4}
            borderColor="transparent"
            flex={1}
          >
            <Text fontSize="$4" fontWeight="600" color="black">
              Complete Setup
            </Text>
          </Button>
        </XStack>
      </YStack>
  );

  if (isModal) {
    return (
      <YStack
        position="absolute"
        top={0}
        left={0}
        right={0}
        bottom={0}
        backgroundColor="rgba(0, 0, 0, 0.5)"
        justifyContent="center"
        alignItems="center"
        zIndex={1000}
      >
        <ScrollView maxHeight="90%" width="100%" maxWidth={800}>
          {formContent}
        </ScrollView>
      </YStack>
    );
  }

  return (
    <ScrollView flex={1} backgroundColor="$background">
      {formContent}
    </ScrollView>
  );
}

