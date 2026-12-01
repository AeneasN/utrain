import React, { useState, useEffect, useRef, useCallback } from 'react';
import { YStack, XStack, Text, Button, Input, ScrollView as TamaguiScrollView } from 'tamagui';
import { Image, ScrollView, Animated, StyleSheet, ActivityIndicator, View, Pressable } from 'react-native';
import { api } from '../lib/api';
import { ProgramListDTO, MuscleGroupDTO, User, SessionDTO, ExerciseInfoDTO } from '../types';
import OnboardingForm, { OnboardingData } from './OnboardingForm';
import ExerciseSearchPicker from './ExerciseSearchPicker';

type Tab = 'settings' | 'programs' | 'home' | 'nutrition' | 'social';

function formatAccountCreated(createdAt: unknown): string {
  if (createdAt == null || createdAt === '') return 'Not available';
  if (typeof createdAt === 'string') {
    const d = new Date(createdAt);
    if (!isNaN(d.getTime())) {
      return d.toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' });
    }
  }
  if (Array.isArray(createdAt) && createdAt.length >= 3) {
    const y = Number(createdAt[0]);
    const mo = Number(createdAt[1]) - 1;
    const day = Number(createdAt[2]);
    const h = Number(createdAt[3] ?? 0);
    const min = Number(createdAt[4] ?? 0);
    const sec = Number(createdAt[5] ?? 0);
    const d = new Date(y, mo, day, h, min, sec);
    if (!isNaN(d.getTime())) {
      return d.toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' });
    }
  }
  return 'Not available';
}

interface DashboardProps {
  user: User;
  token: string;
  onSignOut: () => void;
}

export default function Dashboard({ user, token, onSignOut }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    console.log('Dashboard mounted, user:', user);
    // Set token in API client when dashboard mounts
    api.setToken(token);
  }, [user, token]);

  const handleOnboardingComplete = (data: OnboardingData) => {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem('user_onboarding_completed', 'true');
      localStorage.setItem('user_onboarding_data', JSON.stringify(data));
      localStorage.removeItem('user_onboarding_pending');
    }
    setShowOnboarding(false);
    // Force re-render of home screen to remove pending task
    // Use a state update instead of reload for better UX
    if (activeTab === 'home') {
      // Trigger a re-render by toggling the tab
      setActiveTab('programs');
      setTimeout(() => setActiveTab('home'), 0);
    }
  };

  const handleOnboardingSkip = () => {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem('user_onboarding_pending', 'true');
    }
    setShowOnboarding(false);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return <HomeScreen 
          user={user} 
          onNavigateToPrograms={() => setActiveTab('programs')}
          onOpenOnboarding={() => setShowOnboarding(true)}
        />;
      case 'programs':
        return <ProgramsScreen user={user} />;
      case 'nutrition':
        return <NutritionScreen />;
      case 'social':
        return <SocialScreen />;
      case 'settings':
        return <SettingsScreen onSignOut={onSignOut} />;
      default:
        return <HomeScreen 
          user={user} 
          onNavigateToPrograms={() => setActiveTab('programs')}
          onOpenOnboarding={() => setShowOnboarding(true)}
        />;
    }
  };

  return (
    <YStack flex={1} backgroundColor="$background">
      {/* Top bar: sign out (pairs with bottom dock) */}
      <XStack
        width="100%"
        paddingHorizontal="$4"
        paddingTop="$3"
        paddingBottom="$2"
        alignItems="center"
        justifyContent="flex-end"
        backgroundColor="$background"
        borderBottomWidth={1}
        borderBottomColor="$borderColor"
        gap="$4"
      >
        <Button
          unstyled
          onPress={() => setShowProfile(true)}
          paddingHorizontal="$2"
          paddingVertical="$1"
          pressStyle={{ opacity: 0.7 }}
        >
          <Text fontSize="$4" color="black" fontWeight="600">
            Profile
          </Text>
        </Button>
        <Button
          unstyled
          onPress={onSignOut}
          paddingHorizontal="$2"
          paddingVertical="$1"
          pressStyle={{ opacity: 0.7 }}
        >
          <Text fontSize="$4" color="#FF2F00" fontWeight="600">
            Sign out
          </Text>
        </Button>
      </XStack>

      {/* Main Content Area */}
      <YStack flex={1}>
        {renderContent()}
      </YStack>

      {/* Bottom Dock Navigation */}
      <BottomDock activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Onboarding Modal */}
      {showOnboarding && (
        <OnboardingForm 
          onComplete={handleOnboardingComplete}
          onSkip={handleOnboardingSkip}
          isModal={true}
        />
      )}

      {showProfile && (
        <ProfileModal user={user} onClose={() => setShowProfile(false)} />
      )}
    </YStack>
  );
}

function ProfileModal({ user, onClose }: { user: User; onClose: () => void }) {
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
      padding="$4"
      zIndex={1000}
    >
      <YStack
        backgroundColor="white"
        borderRadius="$4"
        padding="$4"
        width="100%"
        maxWidth={400}
        gap="$4"
      >
        <Text fontSize="$7" fontWeight="bold" color="black">
          Profile
        </Text>

        <YStack gap="$3">
          <YStack gap="$1">
            <Text fontSize="$3" color="$color10" fontWeight="500">
              Username
            </Text>
            <Text fontSize="$4" color="black">
              {user.name || '—'}
            </Text>
          </YStack>

          <YStack gap="$1">
            <Text fontSize="$3" color="$color10" fontWeight="500">
              Email
            </Text>
            <Text fontSize="$4" color="black">
              {user.email || '—'}
            </Text>
          </YStack>

          <YStack gap="$1">
            <Text fontSize="$3" color="$color10" fontWeight="500">
              Account created
            </Text>
            <Text fontSize="$4" color="black">
              {formatAccountCreated(user.createdAt)}
            </Text>
          </YStack>
        </YStack>

        <XStack justifyContent="flex-end">
          <Button
            size="$4"
            backgroundColor="#FF6E6E"
            onPress={onClose}
            borderWidth={4}
            borderColor="transparent"
          >
            <Text fontSize="$4" fontWeight="600" color="black">
              Close
            </Text>
          </Button>
        </XStack>
      </YStack>
    </YStack>
  );
}

interface BottomDockProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

function BottomDock({ activeTab, onTabChange }: BottomDockProps) {
  // Temporarily disabled image requires - Metro bundler crashes with require() for images in web mode
  // TODO: Use alternative image loading method (URI-based or configure Metro bundler)
  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: 'settings', label: 'Settings', icon: null },
    { id: 'programs', label: 'Programs', icon: null },
    { id: 'home', label: 'Home', icon: null },
    { id: 'nutrition', label: 'Nutrition', icon: null },
    { id: 'social', label: 'Social', icon: null },
  ];

  // Render icon with fallback
  const renderIcon = (icon: any, isActive: boolean, label: string) => {
    if (!icon) {
      // Fallback: show first letter of label
      return (
        <YStack
          width={28}
          height={28}
          backgroundColor={isActive ? '$color8' : '$color5'}
          borderRadius="$2"
          alignItems="center"
          justifyContent="center"
          opacity={isActive ? 1 : 0.5}
        >
          <Text fontSize="$3" fontWeight="600" color={isActive ? '$color' : '$color11'}>
            {label[0]}
          </Text>
        </YStack>
      );
    }

    return (
      <Image
        source={icon}
        style={{
          width: 32,
          height: 32,
          opacity: isActive ? 1 : 0.5,
        }}
        resizeMode="contain"
        onError={(e) => {
          console.error('Icon load error:', e);
        }}
      />
    );
  };

  return (
    <XStack
      backgroundColor="$background"
      borderTopWidth={1}
      borderTopColor="$borderColor"
      paddingVertical="$3"
      paddingHorizontal="$4"
      justifyContent="space-around"
      alignItems="center"
      shadowColor="$shadowColor"
      shadowOffset={{ width: 0, height: -2 }}
      shadowOpacity={0.1}
      shadowRadius={4}
      elevation={8}
    >
      {tabs.map((tab) => (
        <Button
          key={tab.id}
          unstyled
          onPress={() => onTabChange(tab.id)}
          flex={1}
          alignItems="center"
          gap="$1"
          paddingVertical="$2"
        >
          <YStack alignItems="center" gap="$1">
            {renderIcon(tab.icon, activeTab === tab.id, tab.label)}
            <Text
              fontSize="$2"
              color={activeTab === tab.id ? '$color' : '$color11'}
              fontWeight={activeTab === tab.id ? '600' : '400'}
            >
              {tab.label}
            </Text>
          </YStack>
        </Button>
      ))}
    </XStack>
  );
}

function TodaysPlanOverlay({
  session,
  fadeAnim,
  onSave,
  onFinish,
  finishing,
}: {
  session: SessionDTO;
  fadeAnim: Animated.Value;
  onSave: () => void;
  onFinish: () => void;
  finishing: boolean;
}) {
  const exercises = session.exercises ?? [];

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFillObject,
        {
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 16,
          zIndex: 2000,
          opacity: fadeAnim,
        },
      ]}
    >
      <YStack
        width="100%"
        maxWidth={480}
        maxHeight="88%"
        backgroundColor="white"
        borderRadius="$4"
        overflow="hidden"
        elevation={12}
        shadowColor="#000"
        shadowOpacity={0.2}
        shadowRadius={12}
      >
        <YStack padding="$4" paddingBottom="$2" borderBottomWidth={1} borderBottomColor="$borderColor">
          <Text fontSize="$7" fontWeight="bold" color="black">
            {"Today's plan"}
          </Text>
          <Text fontSize="$5" color="black" marginTop="$2" fontWeight="600">
            Current day
          </Text>
          <Text fontSize="$4" color="$color11" marginTop="$1">
            Day {session.orderNumber}
            {session.name ? ` — ${session.name}` : ''}
          </Text>
        </YStack>

        <View style={{ flex: 1, minHeight: 120, maxHeight: 360 }}>
          <ScrollView
            contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
            showsVerticalScrollIndicator
          >
            {exercises.length === 0 ? (
              <Text fontSize="$3" color="$color10">
                No exercises listed for this day yet.
              </Text>
            ) : (
              <YStack gap="$3">
                {exercises.map((ex) => (
                  <YStack
                    key={ex.exerciseInstanceId}
                    padding="$3"
                    backgroundColor="$color3"
                    borderRadius="$3"
                    gap="$1"
                  >
                    <Text fontSize="$4" fontWeight="600" color="black">
                      {ex.exerciseName ?? `Exercise #${ex.exerciseId}`}
                    </Text>
                    {ex.exerciseDescription ? (
                      <Text fontSize="$2" color="$color10" numberOfLines={3}>
                        {ex.exerciseDescription}
                      </Text>
                    ) : null}
                    <Text fontSize="$3" color="black">
                      {ex.sets != null && ex.reps != null
                        ? `${ex.sets} × ${ex.reps}${ex.load != null && Number(ex.load) > 0 ? ` @ ${ex.load}` : ''}`
                        : '—'}
                    </Text>
                  </YStack>
                ))}
              </YStack>
            )}
          </ScrollView>
        </View>

        <XStack
          borderTopWidth={1}
          borderTopColor="$borderColor"
          padding="$3"
          gap="$3"
          backgroundColor="$background"
        >
          <Button
            flex={1}
            size="$4"
            backgroundColor="white"
            borderWidth={1}
            borderColor="$borderColor"
            onPress={onSave}
            disabled={finishing}
            opacity={finishing ? 0.5 : 1}
          >
            <Text fontSize="$4" fontWeight="600" color="black">
              Save
            </Text>
          </Button>
          <Button
            flex={1}
            size="$4"
            backgroundColor="#FF6E6E"
            borderWidth={4}
            borderColor="transparent"
            onPress={onFinish}
            disabled={finishing}
          >
            {finishing ? (
              <ActivityIndicator color="black" size="small" />
            ) : (
              <Text fontSize="$4" fontWeight="600" color="black">
                Finish
              </Text>
            )}
          </Button>
        </XStack>
      </YStack>
    </Animated.View>
  );
}

// Placeholder Screen Components
function HomeScreen({ 
  user, 
  onNavigateToPrograms,
  onOpenOnboarding
}: { 
  user: { id: number; name: string; role: string; isTrainer?: boolean };
  onNavigateToPrograms: () => void;
  onOpenOnboarding: () => void;
}) {
  const [hoveredButton, setHoveredButton] = useState<string | null>(null);
  const [hasPendingOnboarding, setHasPendingOnboarding] = useState(false);
  const [overlaySession, setOverlaySession] = useState<SessionDTO | null>(null);
  const [openingPlan, setOpeningPlan] = useState(false);
  const [finishingWorkout, setFinishingWorkout] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Only show pending onboarding for clients, not trainers
    const isClient = user.role?.toLowerCase() === 'client' || 
                     user.role?.toUpperCase() === 'CLIENT' ||
                     (user.isTrainer === false);
    
    if (!isClient) {
      setHasPendingOnboarding(false);
      return;
    }

    // Check if onboarding is pending (per user by ID)
    if (typeof window !== 'undefined' && window.localStorage && user.id) {
      const onboardingCompleted = localStorage.getItem(`user_onboarding_completed_${user.id}`) === 'true';
      const onboardingPending = localStorage.getItem(`user_onboarding_pending_${user.id}`) === 'true';
      setHasPendingOnboarding(!onboardingCompleted && onboardingPending);
    }
  }, [user]);

  useEffect(() => {
    if (overlaySession) {
      fadeAnim.setValue(0);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }).start();
    }
  }, [overlaySession, fadeAnim]);

  const closeOverlay = useCallback(() => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setOverlaySession(null);
      }
    });
  }, [fadeAnim]);

  const handleTodaysPlan = async () => {
    if (openingPlan) return;
    setOpeningPlan(true);
    try {
      const response = await api.getTodaysPlan();
      if (!response.hasProgram) {
        onNavigateToPrograms();
        return;
      }
      if (response.session?.id != null) {
        const detail = await api.getSession(response.session.id);
        setOverlaySession(detail);
      }
    } catch (error) {
      console.error('Error fetching today\'s plan:', error);
      alert('Failed to load today\'s plan. Please try again.');
    } finally {
      setOpeningPlan(false);
    }
  };

  const handleButtonPress = async (buttonName: string) => {
    console.log(`${buttonName} pressed`);
    
    if (buttonName === "Today's Plan") {
      await handleTodaysPlan();
    }
    // TODO: Add functionality for other buttons
  };

  const handleFinishWorkout = async () => {
    if (!overlaySession || finishingWorkout) return;
    setFinishingWorkout(true);
    try {
      await api.completeWorkoutSession(overlaySession.id);
      closeOverlay();
    } catch (error) {
      console.error('Error completing workout:', error);
      alert('Could not mark this day as finished. Please try again.');
    } finally {
      setFinishingWorkout(false);
    }
  };

  return (
    <YStack flex={1} padding="$4" gap="$4" position="relative">
      {/* Welcome Header */}
      <YStack alignItems="center" gap="$2" paddingTop="$4">
        <Text fontSize="$10" fontWeight="bold" color="black">
          Welcome, {user.name}!
        </Text>
        {(user.isTrainer === true || user.role?.toUpperCase() === 'TRAINER' || user.role?.toLowerCase() === 'trainer') && (
          <Text fontSize="$5" color="black">
            Trainer
          </Text>
        )}
      </YStack>

      {/* 2x2 Grid of Buttons */}
      <YStack flex={1} justifyContent="center" gap="$4" paddingHorizontal="$4">
        {/* Top Row */}
        <XStack gap="$4" justifyContent="center">
          <Button
            size="$6"
            backgroundColor="#FF6E6E"
            borderRadius="$4"
            width={150}
            height={150}
            onPress={() => handleButtonPress("Today's Plan")}
            onPressIn={() => setHoveredButton("Today's Plan")}
            onPressOut={() => setHoveredButton(null)}
            onHoverIn={() => setHoveredButton("Today's Plan")}
            onHoverOut={() => setHoveredButton(null)}
            flexDirection="column"
            alignItems="center"
            justifyContent="center"
            borderWidth={4}
            borderColor={hoveredButton === "Today's Plan" ? "#FF2F00" : "transparent"}
            pressStyle={{ borderColor: "#FF2F00", backgroundColor: "#FF6E6E" }}
            hoverStyle={{ borderColor: "#FF2F00", backgroundColor: "#FF6E6E" }}
            disabled={openingPlan}
            opacity={openingPlan ? 0.65 : 1}
          >
            {openingPlan ? (
              <ActivityIndicator color="black" />
            ) : (
              <Text fontSize="$5" fontWeight="600" color="black" textAlign="center">
                {"Today's Plan"}
              </Text>
            )}
          </Button>
          
          <Button
            size="$6"
            backgroundColor="#FF6E6E"
            borderRadius="$4"
            width={150}
            height={150}
            onPress={() => handleButtonPress("Track Your Progress")}
            onPressIn={() => setHoveredButton("Track Your Progress")}
            onPressOut={() => setHoveredButton(null)}
            onHoverIn={() => setHoveredButton("Track Your Progress")}
            onHoverOut={() => setHoveredButton(null)}
            flexDirection="column"
            alignItems="center"
            justifyContent="center"
            borderWidth={4}
            borderColor={hoveredButton === "Track Your Progress" ? "#FF2F00" : "transparent"}
            pressStyle={{ borderColor: "#FF2F00", backgroundColor: "#FF6E6E" }}
            hoverStyle={{ borderColor: "#FF2F00", backgroundColor: "#FF6E6E" }}
          >
            <Text fontSize="$5" fontWeight="600" color="black" textAlign="center">
              Track Your Progress
            </Text>
          </Button>
        </XStack>

        {/* Bottom Row */}
        <XStack gap="$4" justifyContent="center">
          <Button
            size="$6"
            backgroundColor="#FF6E6E"
            borderRadius="$4"
            width={150}
            height={150}
            onPress={() => handleButtonPress("Today's Menu")}
            onPressIn={() => setHoveredButton("Today's Menu")}
            onPressOut={() => setHoveredButton(null)}
            onHoverIn={() => setHoveredButton("Today's Menu")}
            onHoverOut={() => setHoveredButton(null)}
            flexDirection="column"
            alignItems="center"
            justifyContent="center"
            borderWidth={4}
            borderColor={hoveredButton === "Today's Menu" ? "#FF2F00" : "transparent"}
            pressStyle={{ borderColor: "#FF2F00", backgroundColor: "#FF6E6E" }}
            hoverStyle={{ borderColor: "#FF2F00", backgroundColor: "#FF6E6E" }}
          >
            <Text fontSize="$5" fontWeight="600" color="black" textAlign="center">
              Today's Menu
            </Text>
          </Button>
          
          <Button
            size="$6"
            backgroundColor="#FF6E6E"
            borderRadius="$4"
            width={150}
            height={150}
            onPress={() => handleButtonPress("See What's Up")}
            onPressIn={() => setHoveredButton("See What's Up")}
            onPressOut={() => setHoveredButton(null)}
            onHoverIn={() => setHoveredButton("See What's Up")}
            onHoverOut={() => setHoveredButton(null)}
            flexDirection="column"
            alignItems="center"
            justifyContent="center"
            borderWidth={4}
            borderColor={hoveredButton === "See What's Up" ? "#FF2F00" : "transparent"}
            pressStyle={{ borderColor: "#FF2F00", backgroundColor: "#FF6E6E" }}
            hoverStyle={{ borderColor: "#FF2F00", backgroundColor: "#FF6E6E" }}
          >
            <Text fontSize="$5" fontWeight="600" color="black" textAlign="center">
              See What's Up
            </Text>
          </Button>
        </XStack>

        {/* Pending Onboarding Task - positioned right under the buttons with same spacing */}
        {hasPendingOnboarding && (
          <XStack gap="$4" justifyContent="center">
            <Button
              size="$5"
              backgroundColor="#FF6E6E"
              borderRadius="$4"
              width={316} // Same width as two buttons plus gap (150 + 16 + 150)
              onPress={onOpenOnboarding}
              onPressIn={() => setHoveredButton('onboarding')}
              onPressOut={() => setHoveredButton(null)}
              onHoverIn={() => setHoveredButton('onboarding')}
              onHoverOut={() => setHoveredButton(null)}
              borderWidth={4}
              borderColor={hoveredButton === 'onboarding' ? '#FF2F00' : 'transparent'}
              pressStyle={{ borderColor: '#FF2F00', backgroundColor: '#FF6E6E' }}
              hoverStyle={{ borderColor: '#FF2F00', backgroundColor: '#FF6E6E' }}
            >
              <Text fontSize="$5" fontWeight="600" color="black" textAlign="center">
                Complete Your Profile Setup
              </Text>
            </Button>
          </XStack>
        )}
      </YStack>

      {overlaySession && (
        <TodaysPlanOverlay
          session={overlaySession}
          fadeAnim={fadeAnim}
          onSave={closeOverlay}
          onFinish={handleFinishWorkout}
          finishing={finishingWorkout}
        />
      )}
    </YStack>
  );
}

function ProgramsScreen({ user }: { user: { name: string; role: string; isTrainer?: boolean } }) {
  const [programs, setPrograms] = useState<ProgramListDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateProgram, setShowCreateProgram] = useState(false);
  const [createProgramModalKey, setCreateProgramModalKey] = useState(0);
  const [showEditProgram, setShowEditProgram] = useState(false);
  const [editProgramModalKey, setEditProgramModalKey] = useState(0);
  const [programToEdit, setProgramToEdit] = useState<ProgramListDTO | null>(null);
  const [switchingActiveId, setSwitchingActiveId] = useState<number | null>(null);
  const [showCreateExercise, setShowCreateExercise] = useState(false);
  const [hoveredButton, setHoveredButton] = useState<string | null>(null);
  // Check both isTrainer boolean and role string (case-insensitive) for compatibility
  const isTrainer = user.isTrainer === true || user.role?.toUpperCase() === 'TRAINER' || user.role?.toLowerCase() === 'trainer';

  useEffect(() => {
    loadPrograms();
  }, []);

  const loadPrograms = async () => {
    try {
      setLoading(true);
      const programsList = await api.getPrograms();
      setPrograms(programsList);
    } catch (error) {
      console.error('Error loading programs:', error);
    } finally {
      setLoading(false);
    }
  };

  const openEditProgram = (p: ProgramListDTO) => {
    setProgramToEdit(p);
    setEditProgramModalKey((k) => k + 1);
    setShowEditProgram(true);
  };

  const handleSetActiveProgram = async (program: ProgramListDTO) => {
    if (program.active) {
      return;
    }
    try {
      setSwitchingActiveId(program.id);
      await api.setActiveProgram(program.id);
      await loadPrograms();
    } catch (e) {
      console.error('Error setting active program:', e);
      alert('Could not set the active program. Please try again.');
    } finally {
      setSwitchingActiveId(null);
    }
  };

  const handleCreateProgram = () => {
    setCreateProgramModalKey((k) => k + 1);
    setShowCreateProgram(true);
  };

  const handleCreateExercise = () => {
    setShowCreateExercise(true);
  };

  return (
    <YStack flex={1} padding="$4" gap="$4">
      <Text fontSize="$8" fontWeight="bold" color="black" textAlign="center" marginTop="$4">
        Programs
      </Text>

      {/* Action buttons */}
      <YStack gap="$4" paddingHorizontal="$4" marginTop="$4">
        {/* Create New Program - Visible to all */}
        <Button
          size="$5"
          backgroundColor="#FF6E6E"
          borderRadius="$4"
          onPress={handleCreateProgram}
          onPressIn={() => setHoveredButton('createProgram')}
          onPressOut={() => setHoveredButton(null)}
          onHoverIn={() => setHoveredButton('createProgram')}
          onHoverOut={() => setHoveredButton(null)}
          borderWidth={4}
          borderColor={hoveredButton === 'createProgram' ? '#FF2F00' : 'transparent'}
          pressStyle={{ borderColor: '#FF2F00', backgroundColor: '#FF6E6E' }}
          hoverStyle={{ borderColor: '#FF2F00', backgroundColor: '#FF6E6E' }}
        >
          <Text fontSize="$5" fontWeight="600" color="black">
            Create New Program
          </Text>
        </Button>

        {/* Create an Exercise - Visible only to trainers */}
        {isTrainer && (
          <Button
            size="$5"
            backgroundColor="#FF6E6E"
            borderRadius="$4"
            onPress={handleCreateExercise}
            onPressIn={() => setHoveredButton('createExercise')}
            onPressOut={() => setHoveredButton(null)}
            onHoverIn={() => setHoveredButton('createExercise')}
            onHoverOut={() => setHoveredButton(null)}
            borderWidth={4}
            borderColor={hoveredButton === 'createExercise' ? '#FF2F00' : 'transparent'}
            pressStyle={{ borderColor: '#FF2F00', backgroundColor: '#FF6E6E' }}
            hoverStyle={{ borderColor: '#FF2F00', backgroundColor: '#FF6E6E' }}
          >
            <Text fontSize="$5" fontWeight="600" color="black">
              Create an Exercise
            </Text>
          </Button>
        )}
      </YStack>

      {/* Program List */}
      {loading ? (
        <Text fontSize="$4" color="black" textAlign="center" marginTop="$4">
          Loading...
        </Text>
      ) : programs.length === 0 ? (
        <Text fontSize="$4" color="black" textAlign="center" marginTop="$4">
          You currently are not enrolled in a program
        </Text>
      ) : (
        <YStack gap="$2" marginTop="$4" paddingHorizontal="$4">
          {programs.map((program) => {
            const isActive = program.active === true;
            return (
              <XStack
                key={program.id}
                width="100%"
                alignItems="center"
                padding="$3"
                backgroundColor="$background"
                borderRadius="$3"
                borderWidth={1}
                borderColor="$borderColor"
              >
                <Pressable
                  style={{ flex: 1 }}
                  onPress={() => openEditProgram(program)}
                >
                  <YStack alignItems="flex-start">
                    <Text fontSize="$5" fontWeight="600" color="black">
                      {program.name}
                    </Text>
                    <Text fontSize="$3" color="black">
                      {program.numberOfSessions} sessions
                    </Text>
                    {!!program.goal && (
                      <Text fontSize="$2" color="black" marginTop="$1" numberOfLines={2}>
                        {program.goal}
                      </Text>
                    )}
                    <Text fontSize="$2" color="#FF2F00" marginTop="$1" fontWeight="500">
                      Tap to edit
                    </Text>
                  </YStack>
                </Pressable>
                <Pressable
                  onPress={() => handleSetActiveProgram(program)}
                  disabled={switchingActiveId === program.id}
                  style={{
                    marginLeft: 8,
                    justifyContent: 'center',
                    alignItems: 'center',
                    opacity: switchingActiveId === program.id ? 0.5 : 1,
                  }}
                  hitSlop={8}
                >
                  {switchingActiveId === program.id ? (
                    <ActivityIndicator size="small" color="#000" />
                  ) : (
                    <View
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: 3,
                        backgroundColor: isActive ? '#FF6E6E' : 'rgba(0,0,0,0.12)',
                      }}
                    />
                  )}
                </Pressable>
              </XStack>
            );
          })}
        </YStack>
      )}

      {/* Create Program Modal */}
      {showCreateProgram && (
        <CreateProgramModal
          key={createProgramModalKey}
          mode="create"
          onClose={() => setShowCreateProgram(false)}
          onSuccess={() => {
            setShowCreateProgram(false);
            loadPrograms();
          }}
        />
      )}

      {showEditProgram && programToEdit && (
        <CreateProgramModal
          key={editProgramModalKey}
          mode="edit"
          editProgram={programToEdit}
          onClose={() => {
            setShowEditProgram(false);
            setProgramToEdit(null);
          }}
          onSuccess={() => {
            setShowEditProgram(false);
            setProgramToEdit(null);
            loadPrograms();
          }}
        />
      )}

      {/* Create Exercise Modal */}
      {showCreateExercise && (
        <CreateExerciseModal
          onClose={() => setShowCreateExercise(false)}
          onSuccess={() => {
            setShowCreateExercise(false);
          }}
        />
      )}
    </YStack>
  );
}

function NutritionScreen() {
  return (
    <YStack flex={1} alignItems="center" justifyContent="center" padding="$4">
      <Text fontSize="$8" fontWeight="bold" color="black">
        Nutrition
      </Text>
      <Text fontSize="$4" color="black" marginTop="$2" textAlign="center">
        Meal plans will appear here
      </Text>
    </YStack>
  );
}

function SocialScreen() {
  return (
    <YStack flex={1} alignItems="center" justifyContent="center" padding="$4">
      <Text fontSize="$8" fontWeight="bold" color="black">
        Social
      </Text>
      <Text fontSize="$4" color="black" marginTop="$2">
        Connect with others
      </Text>
    </YStack>
  );
}

function SettingsScreen({ onSignOut }: { onSignOut: () => void }) {
  return (
    <YStack flex={1} alignItems="center" justifyContent="center" padding="$4" gap="$4">
      <Text fontSize="$8" fontWeight="bold" color="black">
        Settings
      </Text>
      <Text fontSize="$4" color="black" marginTop="$2">
        App settings and preferences
      </Text>
    </YStack>
  );
}

// Create Program Modal (also used for editing an existing program's days)
function CreateProgramModal({ 
  onClose, 
  onSuccess,
  mode = 'create',
  editProgram = null,
}: { 
  onClose: () => void;
  onSuccess: () => void;
  mode?: 'create' | 'edit';
  editProgram?: ProgramListDTO | null;
}) {
  const isEdit = mode === 'edit' && editProgram != null;
  const [editBootstrapDone, setEditBootstrapDone] = useState(!isEdit);

  const [step, setStep] = useState<'details' | 'exercises'>('details');
  const [name, setName] = useState('');
  const [numberOfDays, setNumberOfDays] = useState('');
  const [goal, setGoal] = useState('');
  const [programId, setProgramId] = useState<number | null>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [selectedExercises, setSelectedExercises] = useState<Map<number, number[]>>(new Map()); // sessionId -> exerciseIds
  const [allExercises, setAllExercises] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingExercises, setLoadingExercises] = useState(false);
  const [saving, setSaving] = useState(false);
  /** Validation + program/session API errors only (not the exercise catalog). */
  const [error, setError] = useState<string | null>(null);
  /** Shown on the details step when the global exercise list fails to load. */
  const [exerciseListError, setExerciseListError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit || !editProgram) {
      return;
    }
    let cancelled = false;
    (async () => {
      setEditBootstrapDone(false);
      setError(null);
      try {
        setProgramId(editProgram.id);
        setName(editProgram.name);
        setNumberOfDays(String(editProgram.numberOfSessions));
        setGoal(editProgram.goal ?? '');
        const sessionList = await api.getSessionsByProgramId(editProgram.id);
        if (cancelled) {
          return;
        }
        if (!Array.isArray(sessionList)) {
          throw new Error('Invalid sessions');
        }
        setSessions(sessionList);
        const m = new Map<number, number[]>();
        for (const s of sessionList) {
          if (s.id == null) {
            continue;
          }
          const full = await api.getSession(s.id);
          if (cancelled) {
            return;
          }
          const ids = (full.exercises || []).map((e: ExerciseInfoDTO) => e.exerciseId);
          m.set(s.id, ids);
        }
        setSelectedExercises(m);
      } catch (e) {
        if (!cancelled) {
          setError('Failed to load program for editing');
        }
      } finally {
        if (!cancelled) {
          setEditBootstrapDone(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, editProgram?.id]);

  const loadExercises = async (): Promise<boolean> => {
    try {
      setLoadingExercises(true);
      setExerciseListError(null);
      const exercises = await api.getAllExercises();
      setAllExercises(Array.isArray(exercises) ? exercises : []);
      return true;
    } catch (err) {
      console.error('Error loading exercises:', err);
      setExerciseListError(
        "We couldn't load the exercise list. Check your connection, then press Next to try again."
      );
      return false;
    } finally {
      setLoadingExercises(false);
    }
  };

  const handleCreateProgram = async () => {
    if (!name.trim()) {
      setError('Program name is required');
      return;
    }
    const days = parseInt(numberOfDays);
    if (!days || days < 1) {
      setError('Number of days must be at least 1');
      return;
    }
    if (goal.trim().length > 2000) {
      setError('Goal must be at most 2000 characters');
      return;
    }

    setLoading(true);
    setError(null);
    setExerciseListError(null);

    try {
      // Program + sessions may already exist if exercise loading failed on a previous attempt, or in edit mode
      if (programId != null && sessions.length > 0) {
        await api.updateProgram(programId, { goal });
        const exercisesLoaded = await loadExercises();
        if (!exercisesLoaded) {
          return;
        }
        setStep('exercises');
        return;
      }

      const program = await api.createProgram({
        name: name.trim(),
        numberOfDays: days,
        goal: goal.trim() || undefined,
      });
      
      if (!program || !program.id) {
        throw new Error('Program was created but no ID was returned');
      }
      
      setProgramId(program.id);
      
      // Sessions are created automatically by the backend - fetch them
      const sessionList = await api.getSessionsByProgramId(program.id);
      if (!sessionList || !Array.isArray(sessionList)) {
        throw new Error('Failed to load sessions for the program');
      }
      setSessions(sessionList);
      
      const exercisesLoaded = await loadExercises();
      if (!exercisesLoaded) {
        return;
      }

      setStep('exercises');
    } catch (err: any) {
      const errorMessage = err?.message || 'Failed to create program. Please try again.';
      setError(errorMessage);
      console.error('Error creating program:', err);
      console.error('Error details:', {
        message: err?.message,
        stack: err?.stack,
        response: err?.response
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleExercise = (exerciseId: number, sessionId: number) => {
    const currentExercises = selectedExercises.get(sessionId) || [];
    
    if (currentExercises.includes(exerciseId)) {
      setSelectedExercises(new Map(selectedExercises.set(sessionId, currentExercises.filter(id => id !== exerciseId))));
    } else {
      setSelectedExercises(new Map(selectedExercises.set(sessionId, [...currentExercises, exerciseId])));
    }
  };

  const handleSaveProgram = async () => {
    if (!programId) return;

    setSaving(true);
    setError(null);
    setExerciseListError(null);

    try {
      if (isEdit) {
        for (const session of sessions) {
          if (!session.id) continue;
          const full = await api.getSession(session.id);
          const existing = (full.exercises || []) as ExerciseInfoDTO[];
          const desired = new Set(selectedExercises.get(session.id) || []);
          for (const ex of existing) {
            if (!desired.has(ex.exerciseId) && ex.exerciseInstanceId != null) {
              await api.deleteExerciseFromSession(session.id, ex.exerciseInstanceId);
            }
          }
          const existingIds = new Set(existing.map((e) => e.exerciseId));
          for (const exerciseId of desired) {
            if (!existingIds.has(exerciseId)) {
              await api.addExerciseToSession(session.id, {
                exerciseId,
                sets: 3,
                reps: 10,
                load: 0,
              });
            }
          }
        }
      } else {
        for (const session of sessions) {
          if (!session.id) continue;
          const exercisesToAdd = selectedExercises.get(session.id) || [];
          for (const exerciseId of exercisesToAdd) {
            try {
              await api.addExerciseToSession(session.id, { 
                exerciseId,
                sets: 3, // Default values
                reps: 10,
                load: 0
              });
            } catch (err) {
              console.error(`Error adding exercise ${exerciseId} to session ${session.id}:`, err);
            }
          }
        }
      }

      onSuccess();
    } catch (err: any) {
      const errorMessage = err?.message || 'Failed to save exercises. Please try again.';
      setError(errorMessage);
      console.error('Error saving exercises:', err);
    } finally {
      setSaving(false);
    }
  };

  if (isEdit && !editBootstrapDone) {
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
        <YStack
          backgroundColor="white"
          borderRadius="$4"
          padding="$4"
          gap="$3"
          alignItems="center"
        >
          <Text fontSize="$4" color="black">
            Loading program…
          </Text>
          <ActivityIndicator size="large" color="#FF2F00" />
        </YStack>
      </YStack>
    );
  }

  if (step === 'details') {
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
        padding="$4"
        zIndex={1000}
      >
        <YStack
          backgroundColor="white"
          borderRadius="$4"
          padding="$4"
          width="100%"
          maxWidth={400}
          gap="$4"
        >
          <Text fontSize="$7" fontWeight="bold" color="black">
            {isEdit ? 'Edit Program' : 'Create New Program'}
          </Text>

          <YStack gap="$3">
            <YStack gap="$2">
              <Text fontSize="$4" fontWeight="600" color="black">
                Program Name
              </Text>
              <Input
                value={name}
                onChangeText={setName}
                placeholder="e.g., 12 Week Strength Program"
                borderColor="$borderColor"
                color="black"
                backgroundColor="white"
                disabled={isEdit}
                opacity={isEdit ? 0.85 : 1}
              />
            </YStack>

            <YStack gap="$2">
              <Text fontSize="$4" fontWeight="600" color="black">
                Number of Days
              </Text>
              <Input
                value={numberOfDays}
                onChangeText={setNumberOfDays}
                placeholder="e.g., 12"
                keyboardType="numeric"
                borderColor="$borderColor"
                color="black"
                backgroundColor="white"
                disabled={isEdit}
                opacity={isEdit ? 0.85 : 1}
              />
            </YStack>

            <YStack gap="$2">
              <Text fontSize="$4" fontWeight="600" color="black">
                Goal (optional)
              </Text>
              <Text fontSize="$2" color="black" opacity={0.65}>
                What you want to achieve with this program
              </Text>
              <Input
                value={goal}
                onChangeText={setGoal}
                placeholder="e.g., Build endurance for a half marathon in fall"
                multiline
                minHeight={80}
                textAlignVertical="top"
                borderColor="$borderColor"
                color="black"
                backgroundColor="white"
              />
            </YStack>

            {error && (
              <Text fontSize="$3" color="red">
                {error}
              </Text>
            )}
            {exerciseListError && (
              <Text fontSize="$3" color="red">
                {exerciseListError}
              </Text>
            )}
          </YStack>

          <XStack gap="$3" justifyContent="flex-end">
            <Button
              size="$4"
              backgroundColor="white"
              borderWidth={1}
              borderColor="$borderColor"
              onPress={onClose}
              disabled={loading || loadingExercises}
            >
              <Text fontSize="$4" color="black">
                Cancel
              </Text>
            </Button>
            <Button
              size="$4"
              backgroundColor="#FF6E6E"
              onPress={handleCreateProgram}
              disabled={loading || loadingExercises}
              borderWidth={4}
              borderColor="transparent"
            >
              <Text fontSize="$4" fontWeight="600" color="black">
                {loadingExercises
                  ? 'Loading exercises...'
                  : loading
                    ? 'Creating...'
                    : 'Next'}
              </Text>
            </Button>
          </XStack>
        </YStack>
      </YStack>
    );
  }

  // Exercise selection step with top dock navigation
  const currentSession = sessions[activeDayIndex];
  const currentSessionId = currentSession?.id;
  const selectedForCurrentDay = currentSessionId ? (selectedExercises.get(currentSessionId) || []) : [];

  return (
    <YStack
      position="absolute"
      top={0}
      left={0}
      right={0}
      bottom={0}
      backgroundColor="rgba(0, 0, 0, 0.5)"
      zIndex={1000}
    >
      <YStack
        backgroundColor="white"
        flex={1}
        maxHeight="90%"
        maxWidth={800}
        alignSelf="center"
        width="100%"
        borderRadius="$4"
        margin="$4"
        overflow="hidden"
      >
        {/* Top Dock Navigation */}
        <XStack
          backgroundColor="$background"
          paddingVertical="$2"
          paddingHorizontal="$4"
          borderBottomWidth={1}
          borderBottomColor="$borderColor"
          justifyContent="space-around"
          alignItems="center"
        >
          {sessions.map((session, index) => (
            <Button
              key={session.id}
              unstyled
              onPress={() => setActiveDayIndex(index)}
              flex={1}
              alignItems="center"
              paddingVertical="$2"
            >
              <Text
                fontSize="$3"
                color={activeDayIndex === index ? 'black' : '$color11'}
                fontWeight={activeDayIndex === index ? '600' : '400'}
              >
                {session.name || `Day ${index + 1}`}
              </Text>
              {activeDayIndex === index && (
                <YStack
                  position="absolute"
                  bottom={0}
                  left={0}
                  right={0}
                  height={3}
                  backgroundColor="#FF6E6E"
                />
              )}
            </Button>
          ))}
        </XStack>

        {/* Exercise Selection Content */}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20 }}
        >
          <YStack gap="$4">
            <YStack gap="$2">
              <Text fontSize="$6" fontWeight="bold" color="black">
                {currentSession?.name || `Day ${activeDayIndex + 1}`}
              </Text>
              <Text fontSize="$4" color="black">
                Select exercises for this day
              </Text>
            </YStack>

            {loadingExercises ? (
              <Text fontSize="$4" color="black">Loading exercises...</Text>
            ) : (
              <ExerciseSearchPicker
                selectedIds={selectedForCurrentDay}
                onToggle={(exerciseId) => {
                  if (currentSessionId) toggleExercise(exerciseId, currentSessionId);
                }}
              />
            )}

            {error && (
              <Text fontSize="$3" color="red" textAlign="center">
                {error}
              </Text>
            )}
          </YStack>
        </ScrollView>

        {/* Bottom Action Buttons */}
        <XStack
          gap="$3"
          padding="$4"
          borderTopWidth={1}
          borderTopColor="$borderColor"
          backgroundColor="white"
        >
          <Button
            size="$4"
            backgroundColor="white"
            borderWidth={1}
            borderColor="$borderColor"
            onPress={onClose}
            disabled={saving}
            flex={1}
          >
            <Text fontSize="$4" color="black">
              Cancel
            </Text>
          </Button>
          <Button
            size="$4"
            backgroundColor="#FF6E6E"
            onPress={handleSaveProgram}
            disabled={saving || !programId}
            borderWidth={4}
            borderColor="transparent"
            flex={1}
          >
            <Text fontSize="$4" fontWeight="600" color="black">
              {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Save Program'}
            </Text>
          </Button>
        </XStack>
      </YStack>
    </YStack>
  );
}

// Create Exercise Modal
function CreateExerciseModal({ 
  onClose, 
  onSuccess 
}: { 
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [primaryMuscleGroups, setPrimaryMuscleGroups] = useState<number[]>([]);
  const [secondaryMuscleGroups, setSecondaryMuscleGroups] = useState<number[]>([]);
  const [muscleGroups, setMuscleGroups] = useState<MuscleGroupDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMuscleGroups, setLoadingMuscleGroups] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadMuscleGroups();
  }, []);

  const loadMuscleGroups = async () => {
    try {
      setLoadingMuscleGroups(true);
      const groups = await api.getAllMuscleGroups();
      setMuscleGroups(groups);
    } catch (err) {
      console.error('Error loading muscle groups:', err);
      setError('Failed to load muscle groups');
    } finally {
      setLoadingMuscleGroups(false);
    }
  };

  const togglePrimaryMuscleGroup = (id: number) => {
    setPrimaryMuscleGroups(prev =>
      prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]
    );
  };

  const toggleSecondaryMuscleGroup = (id: number) => {
    setSecondaryMuscleGroups(prev =>
      prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]
    );
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError('Exercise name is required');
      return;
    }
    if (primaryMuscleGroups.length === 0) {
      setError('At least one primary muscle group is required');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await api.createExercise({
        name: name.trim(),
        description: description.trim() || undefined,
        primaryMuscleGroupIds: primaryMuscleGroups,
        secondaryMuscleGroupIds: secondaryMuscleGroups.length > 0 ? secondaryMuscleGroups : undefined,
      });
      onSuccess();
    } catch (err) {
      setError('Failed to create exercise. Please try again.');
      console.error('Error creating exercise:', err);
    } finally {
      setLoading(false);
    }
  };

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
      padding="$4"
      zIndex={1000}
    >
      <ScrollView
        style={{ maxHeight: '80%', width: '100%', maxWidth: 500 }}
        contentContainerStyle={{ padding: 4 }}
      >
        <YStack
          backgroundColor="white"
          borderRadius="$4"
          padding="$4"
          gap="$4"
        >
          <Text fontSize="$7" fontWeight="bold" color="black">
            Create an Exercise
          </Text>

          <YStack gap="$3">
            <YStack gap="$2">
              <Text fontSize="$4" fontWeight="600" color="black">
                Exercise Name *
              </Text>
              <Input
                value={name}
                onChangeText={setName}
                placeholder="e.g., Bench Press"
                borderColor="$borderColor"
                color="black"
                backgroundColor="white"
              />
            </YStack>

            <YStack gap="$2">
              <Text fontSize="$4" fontWeight="600" color="black">
                Description
              </Text>
              <Input
                value={description}
                onChangeText={setDescription}
                placeholder="e.g., Chest exercise using barbell"
                borderColor="$borderColor"
                color="black"
                backgroundColor="white"
                multiline
                numberOfLines={3}
              />
            </YStack>

            <YStack gap="$2">
              <Text fontSize="$4" fontWeight="600" color="black">
                Primary Muscle Groups * (Select at least one)
              </Text>
              {loadingMuscleGroups ? (
                <Text fontSize="$3" color="black">Loading muscle groups...</Text>
              ) : (
                <XStack flexWrap="wrap" gap="$2">
                  {muscleGroups.map((mg) => (
                    <Button
                      key={mg.id}
                      size="$3"
                      backgroundColor={primaryMuscleGroups.includes(mg.id) ? '#FF6E6E' : 'white'}
                      borderWidth={1}
                      borderColor={primaryMuscleGroups.includes(mg.id) ? '#FF2F00' : '$borderColor'}
                      onPress={() => togglePrimaryMuscleGroup(mg.id)}
                      disabled={loading}
                    >
                      <Text
                        fontSize="$3"
                        color={primaryMuscleGroups.includes(mg.id) ? 'black' : 'black'}
                        fontWeight={primaryMuscleGroups.includes(mg.id) ? '600' : '400'}
                      >
                        {mg.name}
                      </Text>
                    </Button>
                  ))}
                </XStack>
              )}
            </YStack>

            <YStack gap="$2">
              <Text fontSize="$4" fontWeight="600" color="black">
                Secondary Muscle Groups (Optional)
              </Text>
              {loadingMuscleGroups ? (
                <Text fontSize="$3" color="black">Loading muscle groups...</Text>
              ) : (
                <XStack flexWrap="wrap" gap="$2">
                  {muscleGroups.map((mg) => (
                    <Button
                      key={mg.id}
                      size="$3"
                      backgroundColor={secondaryMuscleGroups.includes(mg.id) ? '#FF6E6E' : 'white'}
                      borderWidth={1}
                      borderColor={secondaryMuscleGroups.includes(mg.id) ? '#FF2F00' : '$borderColor'}
                      onPress={() => toggleSecondaryMuscleGroup(mg.id)}
                      disabled={loading || primaryMuscleGroups.includes(mg.id)}
                    >
                      <Text
                        fontSize="$3"
                        color="black"
                        fontWeight={secondaryMuscleGroups.includes(mg.id) ? '600' : '400'}
                        opacity={primaryMuscleGroups.includes(mg.id) ? 0.5 : 1}
                      >
                        {mg.name}
                      </Text>
                    </Button>
                  ))}
                </XStack>
              )}
            </YStack>

            {error && (
              <Text fontSize="$3" color="red">
                {error}
              </Text>
            )}
          </YStack>

          <XStack gap="$3" justifyContent="flex-end">
            <Button
              size="$4"
              backgroundColor="white"
              borderWidth={1}
              borderColor="$borderColor"
              onPress={onClose}
              disabled={loading}
            >
              <Text fontSize="$4" color="black">
                Cancel
              </Text>
            </Button>
            <Button
              size="$4"
              backgroundColor="#FF6E6E"
              onPress={handleSubmit}
              disabled={loading || primaryMuscleGroups.length === 0}
              borderWidth={4}
              borderColor="transparent"
            >
              <Text fontSize="$4" fontWeight="600" color="black">
                {loading ? 'Creating...' : 'Create'}
              </Text>
            </Button>
          </XStack>
        </YStack>
      </ScrollView>
    </YStack>
  );
}

