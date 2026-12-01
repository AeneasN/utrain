/**
 * TypeScript types matching the backend DTOs
 */

export type UserRole = 'CLIENT' | 'TRAINER';

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  isTrainer: boolean;
  /** ISO-8601 from API; may be missing on older client caches */
  createdAt?: string;
}

export interface CreateUserRequest {
  name: string;
  email: string;
  role: UserRole;
  password: string;
}

export interface Program {
  id: number;
  clientId: number;
  name: string;
  numberOfSessions: number;
  /** Optional: what the user wants to achieve */
  goal?: string | null;
  createdAt: string;
}

export interface ProgramListDTO {
  id: number;
  name: string;
  numberOfSessions: number;
  /** What the user wants to achieve (optional) */
  goal?: string | null;
  /** True if this is the program used for Today's plan; only one is active at a time */
  active?: boolean;
}

export interface CreateProgramRequest {
  name: string;
  userId: number;
  numberOfDays: number;
  /** Optional: what you want to achieve with this program */
  goal?: string;
}

export interface Session {
  id: number;
  programId: number;
  name: string;
  orderNumber: number;
  createdAt: string;
}

export interface CreateSessionRequest {
  name?: string;
}

export interface UpdateSessionRequest {
  name: string;
}

export interface Exercise {
  id: number;
  name: string;
  description?: string;
  primaryMuscleGroups: number[];
  secondaryMuscleGroups?: number[];
  /** Difficulty enum ID (1=Beginner, 2=Intermediate, 3=Advanced) */
  difficulty?: number | null;
  /** Equipment enum ID */
  equipment?: number | null;
  /** Movement pattern enum ID */
  movementPattern?: number | null;
  createdAt: string;
}

export interface CreateExerciseRequest {
  name: string;
  description?: string;
  primaryMuscleGroupIds: number[];
  secondaryMuscleGroupIds?: number[];
  difficultyId?: number;
  equipmentId?: number;
  movementPatternId?: number;
}

export interface MuscleGroupDTO {
  id: number;
  name: string;
}

/** Generic id/name option for enum-backed fields (difficulty, equipment, movement pattern). */
export interface EnumOptionDTO {
  id: number;
  name: string;
}

/** Filters accepted by the exercise search endpoint. */
export interface ExerciseSearchFilters {
  search?: string;
  muscleGroupId?: number;
  difficulty?: number;
  equipment?: number;
  movementPattern?: number;
}

export interface AuthResponse {
  token: string;
  user: User;
  tokenType: string;
}

export interface TodaysPlanResponse {
  hasProgram: boolean;
  session: SessionDTO | null;
}

export interface SessionDTO {
  id: number;
  programId: number;
  name: string;
  orderNumber: number;
  createdAt: string;
  exercises?: ExerciseInfoDTO[];
}

export interface ExerciseInfoDTO {
  exerciseInstanceId: number;
  exerciseId: number;
  exerciseName?: string;
  exerciseDescription?: string;
  orderNumber: number;
  sets?: number;
  reps?: number;
  load?: number;
}

export interface MuscleGroupDTO {
  id: number;
  name: string;
}

