export type Role = "STUDENT" | "TEACHER" | "ADMIN";

export type UserStatus = "ACTIVE" | "INACTIVE";

export type GradeLevel = "GRADE_10" | "GRADE_11" | "GRADE_12";

export type AvatarMimeType = "image/jpeg" | "image/png" | "image/webp";

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  role: Role;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StudentProfile {
  grade: GradeLevel | null;
  schoolName: string | null;
}
