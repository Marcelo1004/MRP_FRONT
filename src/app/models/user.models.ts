export type UserRole = 'ROLE_ADMIN' | 'ROLE_PLANNER' | 'ROLE_PURCHASER' | 'ROLE_WAREHOUSE';

export interface UserResponseDTO {
  id: number;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  avatarUrl?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  documentId?: string | null;
  createdAt: string;
}

export interface UserCreateRequest {
  username: string;
  email: string;
  fullName: string;
  password: string;
  role: UserRole;
}

export interface UserUpdateRequest {
  email: string;
  fullName: string;
  role: UserRole;
}

export interface PasswordResetRequest {
  newPassword: string;
}

export interface ProfileUpdateRequest {
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  documentId?: string | null;
}

export interface ChangeOwnPasswordRequest {
  currentPassword: string;
  newPassword: string;
}

