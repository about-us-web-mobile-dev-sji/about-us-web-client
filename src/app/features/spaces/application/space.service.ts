import { Injectable, inject } from '@angular/core';
import { SPACE_REPOSITORY } from '../domain/ports/space.repository';
import type {
  ArchiveSpaceCommand,
  AssignManagerCommand,
  CreateSpaceCommand,
  DeleteSpaceCommand,
  EnsureSchoolRootCommand,
  EnsureSchoolRootResult,
  MoveSpaceCommand,
  RestoreSpaceCommand,
  Space,
  SpaceEffectiveManagers,
  SpaceMembership,
  SpaceMembersPage,
} from '../domain/models/space.model';

@Injectable({ providedIn: 'root' })
export class SpaceService {
  private readonly repository = inject(SPACE_REPOSITORY);

  getSchoolTree(schoolId: string): Promise<Space[]> {
    return this.repository.getSchoolTree(schoolId);
  }

  getPathToRoot(spaceId: string): Promise<Space[]> {
    return this.repository.getPathToRoot(spaceId);
  }

  getSubtree(spaceId: string): Promise<Space[]> {
    return this.repository.getSubtree(spaceId);
  }

  ensureSchoolRoot(command: EnsureSchoolRootCommand): Promise<EnsureSchoolRootResult> {
    return this.repository.ensureSchoolRoot(command);
  }

  createSpace(command: CreateSpaceCommand): Promise<Space> {
    return this.repository.createSpace(command);
  }

  getEffectiveManagers(spaceId: string): Promise<SpaceEffectiveManagers> {
    return this.repository.getEffectiveManagers(spaceId);
  }

  assignManager(command: AssignManagerCommand): Promise<SpaceMembership> {
    return this.repository.assignManager(command);
  }

  removeManager(spaceId: string): Promise<SpaceMembership> {
    return this.repository.removeManager(spaceId);
  }

  listMembers(spaceId: string, page: number, limit: number): Promise<SpaceMembersPage> {
    return this.repository.listMembers(spaceId, page, limit);
  }

  addMember(spaceId: string, userId: string): Promise<SpaceMembership> {
    return this.repository.addMember(spaceId, userId);
  }

  removeMember(spaceId: string, userId: string): Promise<SpaceMembership> {
    return this.repository.removeMember(spaceId, userId);
  }

  archiveSpace(command: ArchiveSpaceCommand): Promise<void> {
    return this.repository.archiveSpace(command);
  }

  restoreSpace(command: RestoreSpaceCommand): Promise<void> {
    return this.repository.restoreSpace(command);
  }

  deleteSpace(command: DeleteSpaceCommand): Promise<void> {
    return this.repository.deleteSpace(command);
  }

  moveSpace(command: MoveSpaceCommand): Promise<void> {
    return this.repository.moveSpace(command);
  }
}
