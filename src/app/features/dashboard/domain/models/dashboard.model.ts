export type DashboardAlertCode =
  | 'REPORTED_ANSWERS'
  | 'FAILED_INDEXING'
  | 'BLOCKED_SCHOOLS'
  | 'AI_SERVICE_UNREACHABLE';

export interface DashboardAlert {
  code: DashboardAlertCode;
  count: number;
}

export interface IndexingCounts {
  pending: number;
  processing: number;
  indexed: number;
  failed: number;
  deleted: number;
}

/** Vue synthétique de la plateforme (cahier des charges §4.5), telle que renvoyée par GET /dashboard. */
export interface Dashboard {
  schools: { total: number; active: number; blocked: number; inactive: number };
  users: { total: number; active: number; suspended: number };
  spaces: { total: number; archived: number };
  documents: { total: number; byCategorie: Record<string, number> };
  conversations: { total: number; questionsLast7Days: number };
  reportedAnswers: { total: number; last7Days: number };
  indexing: IndexingCounts | null;
  alerts: DashboardAlert[];
  generatedAt: string;
}
