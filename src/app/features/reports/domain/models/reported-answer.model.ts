import type { UserSummary } from '../../../../shared/users/user-summary';

export interface AnswerReference {
  resourceId: string;
  espaceId: string;
  version: number;
  page: number;
  text: string;
  nom?: string;
}

/** Réponse signalée comme incorrecte (GET /chat/reports), pour le suivi des conversations (§4.5). */
export interface ReportedAnswer {
  id: string;
  conversationId: string;
  conversationTitle: string;
  question: string | null;
  answer: string;
  model: string | null;
  references: AnswerReference[];
  answeredAt: string;
  reportedAt: string;
  reason: string | null;
  user: UserSummary | null;
}

export interface ReportedAnswersPage {
  items: ReportedAnswer[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
