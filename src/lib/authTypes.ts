import type { FoundationLevel, LearningDirection } from './learningProfile';

export type AppUserRole = 'admin' | 'learner';
export type AppPortal = 'admin' | 'student' | 'studio';
export type MathLearningStage = 'high' | 'middle' | 'primary' | null;
export type GradeLevel =
  | 'grade_1'
  | 'grade_2'
  | 'grade_3'
  | 'grade_4'
  | 'grade_5'
  | 'grade_6'
  | 'grade_7'
  | 'grade_8'
  | 'grade_9'
  | 'grade_10'
  | 'grade_11'
  | 'grade_12'
  | null;

export interface StoredAppUser {
  id: string;
  username: string;
  displayName: string;
  canAccessStudio: boolean;
  defaultPortal: AppPortal;
  mathStage: MathLearningStage;
  gradeLevel: GradeLevel;
  adultConfirmedAt: number | null;
  foundationLevel: FoundationLevel | null;
  learningDirection: LearningDirection | null;
  goalContext: string | null;
  role: AppUserRole;
  isActive: boolean;
  passwordHash: string;
  passwordSalt: string;
  createdAt: number;
  updatedAt: number;
  lastLoginAt: number | null;
}

export interface AppSession {
  id: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
  lastSeenAt: number;
}

export interface AuthStore {
  users: StoredAppUser[];
  sessions: AppSession[];
}

export interface AppUser {
  id: string;
  username: string;
  displayName: string;
  canAccessStudio: boolean;
  defaultPortal: AppPortal;
  mathStage: MathLearningStage;
  gradeLevel: GradeLevel;
  adultConfirmedAt: number | null;
  foundationLevel: FoundationLevel | null;
  learningDirection: LearningDirection | null;
  goalContext: string | null;
  role: AppUserRole;
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
  lastLoginAt: number | null;
}
