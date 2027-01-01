import type { UserSummary } from '../../../../shared/users/user-summary';

export interface EventLog {
  id: string;
  name: string;
  /** Phrase lisible décrivant l'événement. */
  message: string;
  entityType: string;
  entityId: string;
  actor: UserSummary | null;
  payload: Record<string, unknown>;
  occurredAt: string;
}
/** Résultat de GET /event-logs/verify : intégrité de la chaîne d'audit (non-répudiation, §4.5). */
export interface AuditChainVerification {
  valid: boolean;
  checked: number;
  brokenAt: { id: string; sequence: number | null } | null;
}
