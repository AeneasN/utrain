/**
 * API client for connecting to the Spring Boot backend
 * Base URL: http://localhost:8080/api
 */

import { AuthResponse, EnumOptionDTO, Exercise, ExerciseSearchFilters, MuscleGroupDTO, Program, ProgramListDTO, SessionDTO, TodaysPlanResponse } from '../types';

const API_BASE_URL = 'http://localhost:8080/api';

export class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  setToken(token: string | null) {
    this.token = token;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined),
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      // Try to get error message from response body
      let errorMessage = `API Error: ${response.status} ${response.statusText}`;
      try {
        const errorText = await response.text();
        if (errorText) {
          try {
            const errorJson = JSON.parse(errorText);
            errorMessage = errorJson.message || errorJson.error || errorMessage;
          } catch {
            errorMessage = errorText || errorMessage;
          }
        }
      } catch {
        // Use default error message
      }
      throw new Error(errorMessage);
    }

    // Handle empty responses (like 204 No Content)
    if (response.status === 204) {
      return {} as T;
    }

    // Get response text first to handle potential JSON parsing errors
    const responseText = await response.text();
    if (!responseText || responseText.trim() === '') {
      return {} as T;
    }

    try {
      return JSON.parse(responseText);
    } catch (error) {
      console.error('JSON parse error:', error);
      console.error('Response text:', responseText);
      throw new Error(`Invalid JSON response: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Authentication endpoints
  async login(email: string, password: string) {
    return this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async register(data: {
    name: string;
    email: string;
    role: 'CLIENT' | 'TRAINER';
    password: string;
  }) {
    return this.request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // User endpoints
  async createUser(data: {
    name: string;
    email: string;
    role: 'CLIENT' | 'TRAINER';
    password: string;
  }) {
    return this.request('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Program endpoints
  async createProgram(data: {
    name: string;
    numberOfDays: number;
    goal?: string;
  }) {
    const body: {
      name: string;
      numberOfDays: number;
      goal?: string;
    } = { name: data.name, numberOfDays: data.numberOfDays };
    if (data.goal != null && data.goal.trim() !== '') {
      body.goal = data.goal.trim();
    }
    return this.request<Program>('/programs', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async updateProgram(
    programId: number,
    data: { goal?: string }
  ) {
    return this.request(`/programs/${programId}`, {
      method: 'PUT',
      body: JSON.stringify({ goal: data.goal != null && data.goal.trim() !== '' ? data.goal.trim() : null }),
    });
  }

  async getPrograms() {
    return this.request<ProgramListDTO[]>('/programs');
  }

  async getProgramsByUserId(userId: number) {
    return this.request(`/programs/user/${userId}`);
  }

  async deleteProgram(programId: number) {
    return this.request(`/programs/${programId}`, {
      method: 'DELETE',
    });
  }

  async setActiveProgram(programId: number) {
    return this.request(`/programs/${programId}/active`, {
      method: 'PUT',
    });
  }

  // Session endpoints
  async getSessionsByProgramId(programId: number) {
    return this.request(`/programs/${programId}/sessions`);
  }

  async createSession(programId: number, data: { name?: string }) {
    return this.request(`/programs/${programId}/sessions`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getSession(sessionId: number) {
    return this.request<SessionDTO>(`/sessions/${sessionId}`);
  }

  async completeWorkoutSession(sessionId: number) {
    return this.request(`/sessions/${sessionId}/complete-workout`, {
      method: 'POST',
    });
  }

  async updateSessionName(sessionId: number, name: string) {
    return this.request(`/sessions/${sessionId}`, {
      method: 'PUT',
      body: JSON.stringify({ name }),
    });
  }

  async deleteSession(sessionId: number) {
    return this.request(`/sessions/${sessionId}`, {
      method: 'DELETE',
    });
  }

  async addExerciseToSession(sessionId: number, data: {
    exerciseId: number;
    sets?: number;
    reps?: number;
    load?: number;
  }) {
    return this.request(`/sessions/${sessionId}/exercises`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteExerciseFromSession(sessionId: number, exerciseInstanceId: number) {
    return this.request(
      `/sessions/${sessionId}/exercise-instances/${exerciseInstanceId}`,
      { method: 'DELETE' }
    );
  }

  // Exercise endpoints
  /**
   * Search exercises by name prefix and optional field filters.
   * The backend matches `search` as a case-insensitive prefix (e.g. "be" -> "Bench Press").
   */
  async searchExercises(filters: ExerciseSearchFilters = {}): Promise<Exercise[]> {
    const params = new URLSearchParams();
    if (filters.search && filters.search.trim()) params.append('search', filters.search.trim());
    if (filters.muscleGroupId != null) params.append('muscleGroupId', String(filters.muscleGroupId));
    if (filters.difficulty != null) params.append('difficulty', String(filters.difficulty));
    if (filters.equipment != null) params.append('equipment', String(filters.equipment));
    if (filters.movementPattern != null) params.append('movementPattern', String(filters.movementPattern));

    const query = params.toString();
    const data = await this.request<unknown>(`/exercises${query ? `?${query}` : ''}`);
    return Array.isArray(data) ? (data as Exercise[]) : [];
  }

  /** All rows from the exercises table (for program builder, etc.) */
  async getAllExercises() {
    const data = await this.request<unknown>('/exercises');
    if (Array.isArray(data)) {
      return data;
    }
    return [];
  }

  async getExercisesByMuscleGroup(muscleGroupId: number) {
    return this.request(`/exercises/muscle-group/${muscleGroupId}`);
  }

  async getAllMuscleGroups(): Promise<MuscleGroupDTO[]> {
    const data = await this.request<unknown>('/exercises/muscle-groups');
    return Array.isArray(data) ? (data as MuscleGroupDTO[]) : [];
  }

  async getAllDifficulties(): Promise<EnumOptionDTO[]> {
    const data = await this.request<unknown>('/exercises/difficulties');
    return Array.isArray(data) ? (data as EnumOptionDTO[]) : [];
  }

  async getAllEquipment(): Promise<EnumOptionDTO[]> {
    const data = await this.request<unknown>('/exercises/equipment');
    return Array.isArray(data) ? (data as EnumOptionDTO[]) : [];
  }

  async getAllMovementPatterns(): Promise<EnumOptionDTO[]> {
    const data = await this.request<unknown>('/exercises/movement-patterns');
    return Array.isArray(data) ? (data as EnumOptionDTO[]) : [];
  }

  async createExercise(data: {
    name: string;
    description?: string;
    primaryMuscleGroupIds: number[];
    secondaryMuscleGroupIds?: number[];
  }) {
    return this.request('/exercises', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteExercise(exerciseId: number) {
    return this.request(`/exercises/${exerciseId}`, {
      method: 'DELETE',
    });
  }

  // Today's Plan endpoint
  async getTodaysPlan() {
    return this.request<TodaysPlanResponse>('/sessions/todays-plan');
  }
}

// Export a singleton instance
export const api = new ApiClient();

