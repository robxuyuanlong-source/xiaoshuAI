import type {
  AppPortal,
  AppUser,
  AppUserRole,
  GradeLevel,
  MathLearningStage,
} from '@/lib/authTypes';

export interface AdminUserEditor extends AppUser {
  draftCanAccessStudio: boolean;
  draftDisplayName: string;
  draftDefaultPortal: AppPortal;
  draftGradeLevel: GradeLevel;
  draftIsActive: boolean;
  draftMathStage: MathLearningStage;
  draftPassword: string;
  draftRole: AppUserRole;
}

export function toAdminUserEditor(user: AppUser): AdminUserEditor {
  return {
    ...user,
    draftCanAccessStudio: user.canAccessStudio,
    draftDisplayName: user.displayName,
    draftDefaultPortal: user.defaultPortal,
    draftGradeLevel: user.gradeLevel,
    draftIsActive: user.isActive,
    draftMathStage: user.mathStage,
    draftPassword: '',
    draftRole: user.role,
  };
}
