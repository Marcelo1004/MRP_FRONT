export type BackupType = 'AUTOMATIC' | 'MANUAL';
export type BackupStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';

export interface BackupRecord {
  id: number;
  uuid: string;
  type: BackupType;
  status: BackupStatus;
  startedAt: string;
  completedAt: string | null;
  sizeBytes: number | null;
  storageLocation: string | null;
  checksumSha256: string | null;
  requestedBy: string;
  errorMessage: string | null;
  createdAt: string;
}

export interface RestoreResponse {
  status: string;
  backupId: number;
  uuid: string;
  checksumSha256: string;
  message: string;
}
