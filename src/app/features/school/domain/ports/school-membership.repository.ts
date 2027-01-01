import { InjectionToken } from '@angular/core';
import type {
  ReplaceAdministratorCommand,
  ReplaceAdministratorResult,
  AcceptedInvitation,
  InviteMemberCommand,
  SentInvitation,
  InvitationListQuery,
  InvitationPage,
  SchoolInvitation,
  MemberListQuery,
  MemberPage,
} from '../models/school-membership.model';

export const SCHOOL_MEMBERSHIP_REPOSITORY = new InjectionToken<SchoolMembershipRepository>(
  'SCHOOL_MEMBERSHIP_REPOSITORY',
);

export interface SchoolMembershipRepository {
  replaceAdministrator(
    schoolId: string,
    command: ReplaceAdministratorCommand,
  ): Promise<ReplaceAdministratorResult>;
  /** UC-16: the signed-in user joins the school with the token received by e-mail. */
  acceptInvitation(schoolId: string, token: string): Promise<AcceptedInvitation>;
  /** Avec `spaceId`, invitation du gérant de cet espace (l'invité rejoint aussi l'espace). */
  inviteMember(schoolId: string, command: InviteMemberCommand, spaceId?: string): Promise<SentInvitation>;
  listInvitations(schoolId: string, query: InvitationListQuery, spaceId?: string): Promise<InvitationPage>;
  /** Administrateur de l'école : suspendre un membre, lever sa suspension, le retirer (révocation). */
  suspendMember(schoolId: string, userId: string): Promise<void>;
  cancelMemberSuspension(schoolId: string, userId: string): Promise<void>;
  revokeMember(schoolId: string, userId: string): Promise<void>;
  /** Administrateur : tous les membres (hors révoqués) ; membre : les membres actifs, sans e-mail. */
  listMembers(schoolId: string, query: MemberListQuery): Promise<MemberPage>;
  /** Crée une nouvelle invitation (nouvel id, nouveau jeton, 7 jours) et annule les anciennes en attente. */
  resendInvitation(schoolId: string, invitationId: string): Promise<SchoolInvitation>;
  /** Seulement pour une invitation PENDING ou EXPIRED ; le lien reçu par e-mail ne marche plus ensuite. */
  cancelInvitation(schoolId: string, invitationId: string): Promise<SchoolInvitation>;
}
