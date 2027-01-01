import { Injectable, inject } from '@angular/core';
import { SCHOOL_MEMBERSHIP_REPOSITORY } from '../domain/ports/school-membership.repository';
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
} from '../domain/models/school-membership.model';

@Injectable({ providedIn: 'root' })
export class SchoolMembershipService {
  private readonly repository = inject(SCHOOL_MEMBERSHIP_REPOSITORY);

  async replaceAdministrator(
    schoolId: string,
    command: ReplaceAdministratorCommand,
  ): Promise<ReplaceAdministratorResult> {
    return await this.repository.replaceAdministrator(schoolId, command);
  }

  acceptInvitation(schoolId: string, token: string): Promise<AcceptedInvitation> {
    return this.repository.acceptInvitation(schoolId, token);
  }


  inviteMember(schoolId: string, command: InviteMemberCommand, spaceId?: string): Promise<SentInvitation> {
    return this.repository.inviteMember(schoolId, command, spaceId);
  }

  listMembers(schoolId: string, query: MemberListQuery): Promise<MemberPage> {
    return this.repository.listMembers(schoolId, query);
  }

  suspendMember(schoolId: string, userId: string): Promise<void> {
    return this.repository.suspendMember(schoolId, userId);
  }

  cancelMemberSuspension(schoolId: string, userId: string): Promise<void> {
    return this.repository.cancelMemberSuspension(schoolId, userId);
  }

  revokeMember(schoolId: string, userId: string): Promise<void> {
    return this.repository.revokeMember(schoolId, userId);
  }

  listInvitations(schoolId: string, query: InvitationListQuery, spaceId?: string): Promise<InvitationPage> {
    return this.repository.listInvitations(schoolId, query, spaceId);
  }

  resendInvitation(schoolId: string, invitationId: string): Promise<SchoolInvitation> {
    return this.repository.resendInvitation(schoolId, invitationId);
  }

  cancelInvitation(schoolId: string, invitationId: string): Promise<SchoolInvitation> {
    return this.repository.cancelInvitation(schoolId, invitationId);
  }
}
