export interface AuditLogEntry {
  id: number;
  uuid: string;
  organizationId: number | null;
  organizationCode?: string | null;
  organizationName?: string | null;
  userId: number | null;
  usernameSnapshot: string;
  actorEmail?: string | null;
  actorFullName?: string | null;
  actorRoles?: string | null;
  action: string;
  module: string;
  entityType: string;
  entityId: string;
  entityCode?: string | null;
  entityDisplayName?: string | null;
  result: string;
  requestMethod?: string | null;
  requestPath?: string | null;
  ipAddress: string;
  userAgent: string;
  beforeState?: Record<string, any> | null;
  afterState?: Record<string, any> | null;
  changedFields?: Record<string, any> | null;
  details: Record<string, any>;
  correlationId?: string | null;
  semanticDescription?: string | null;
  createdAt: string;
}

export interface AuditLogFilter {
  search?: string;
  username?: string;
  action?: string;
  module?: string;
  result?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  size?: number;
}
