// ── Generic API wrappers ──────────────────────────────────────────
export interface ApiError {
  code: string;
  message: string;
  details: string[];
}

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: ApiError | null;
  timestamp: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  pageNumber?: number;
  pageSize?: number;
  number?: number;
  size?: number;
  first?: boolean;
  last?: boolean;
  isLast?: boolean;
}
