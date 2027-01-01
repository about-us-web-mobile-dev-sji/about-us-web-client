import { Injectable, inject, signal } from '@angular/core';
import { SpaceService } from './space.service';
import { SchoolFacade } from '../../school/application/school.facade';
import { SchoolMembershipFacade } from '../../school/application/school-membership.facade';
import { MembershipStatus } from '../../school/domain/models/school-membership.model';

/** Garde-fou : 10 pages de 100 membres. */
const MAX_MEMBER_PAGES = 10;
import { userLabel, type UserSummary } from '../../../shared/users/user-summary';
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
  SpaceListItem,
  SpaceMembership,
  SpaceMembersPage,
} from '../domain/models/space.model';

@Injectable({ providedIn: 'root' })
export class SpaceFacade {
  private readonly service = inject(SpaceService);
  private readonly schoolFacade = inject(SchoolFacade);
  private readonly schoolMembers = inject(SchoolMembershipFacade);

  readonly spaces = signal<SpaceListItem[]>([]);
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);

  async getSchoolTree(schoolId: string): Promise<Space[]> {
    try {
      return await this.service.getSchoolTree(schoolId);
    } catch (error) {
      console.error("Erreur lors de la récupération de l'arborescence des espaces:", error);
      throw error;
    }
  }

  /** L'espace et ses ancêtres, de la racine de l'école jusqu'à lui. */
  async getPathFromRoot(spaceId: string): Promise<Space[]> {
    return [...(await this.service.getPathToRoot(spaceId))].sort((a, b) => a.depth - b.depth);
  }

  /** Sous-arbre d'un espace géré : le gérant ne voit pas les espaces au-dessus du sien. */
  getSubtree(spaceId: string): Promise<Space[]> {
    return this.service.getSubtree(spaceId);
  }

  async ensureSchoolRoot(command: EnsureSchoolRootCommand): Promise<EnsureSchoolRootResult> {
    try {
      return await this.service.ensureSchoolRoot(command);
    } catch (error) {
      console.error("Erreur lors de l'initialisation de l'espace racine:", error);
      throw error;
    }
  }

  async createSpace(command: CreateSpaceCommand): Promise<Space> {
    try {
      return await this.service.createSpace(command);
    } catch (error) {
      console.error("Erreur lors de la création de l'espace:", error);
      throw error;
    }
  }

  async getEffectiveManagers(spaceId: string): Promise<SpaceEffectiveManagers> {
    try {
      return await this.service.getEffectiveManagers(spaceId);
    } catch (error) {
      console.error('Erreur lors de la récupération des managers:', error);
      throw error;
    }
  }

  async assignManager(command: AssignManagerCommand): Promise<SpaceMembership> {
    try {
      return await this.service.assignManager(command);
    } catch (error) {
      console.error("Erreur lors de l'assignation de l'administrateur:", error);
      throw error;
    }
  }

  async removeManager(spaceId: string): Promise<SpaceMembership> {
    try {
      return await this.service.removeManager(spaceId);
    } catch (error) {
      console.error("Erreur lors du retrait de l'administrateur:", error);
      throw error;
    }
  }

  listMembers(spaceId: string, page: number, limit: number): Promise<SpaceMembersPage> {
    return this.service.listMembers(spaceId, page, limit);
  }

  addMember(spaceId: string, userId: string): Promise<SpaceMembership> {
    return this.service.addMember(spaceId, userId);
  }

  removeMember(spaceId: string, userId: string): Promise<SpaceMembership> {
    return this.service.removeMember(spaceId, userId);
  }

  async archiveSpace(command: ArchiveSpaceCommand): Promise<void> {
    try {
      await this.service.archiveSpace(command);
    } catch (error) {
      console.error("Erreur lors de l'archivage de l'espace:", error);
      throw error;
    }
  }

  async restoreSpace(command: RestoreSpaceCommand): Promise<void> {
    try {
      await this.service.restoreSpace(command);
    } catch (error) {
      console.error("Erreur lors de la restauration de l'espace:", error);
      throw error;
    }
  }

  async deleteSpace(command: DeleteSpaceCommand): Promise<void> {
    try {
      await this.service.deleteSpace(command);
    } catch (error) {
      console.error("Erreur lors de la suppression de l'espace:", error);
      throw error;
    }
  }

  async moveSpace(command: MoveSpaceCommand): Promise<void> {
    try {
      await this.service.moveSpace(command);
    } catch (error) {
      console.error("Erreur lors du déplacement de l'espace:", error);
      throw error;
    }
  }

  /**
   * Candidats à la gestion d'un espace : les membres actifs de l'école, comme l'exige l'API.
   * GET /schools/:id/members est ouvert à l'administrateur d'école et aux gestionnaires,
   * contrairement à GET /users (super-administrateur seulement).
   */
  async listActiveMembersForSchool(schoolId: string): Promise<UserSummary[]> {
    // L'API renvoie au plus 100 membres par page : parcourir toutes les pages.
    const members: UserSummary[] = [];
    for (let page = 1, totalPages = 1; page <= totalPages && page <= MAX_MEMBER_PAGES; page++) {
      const result = await this.schoolMembers.listMembers(schoolId, { status: MembershipStatus.ACTIVE, page, limit: 100 });
      totalPages = result.totalPages;
      members.push(
        ...result.items
          .filter((member) => member.status === null || member.status === MembershipStatus.ACTIVE)
          .map((member) => member.user),
      );
    }
    return members;
  }

  formatUserLabel(user: UserSummary): string {
    const name = user.fullName?.trim();
    if (name && user.email) return `${name} (${user.email})`;
    return userLabel(user);
  }

  async loadAllSpaces(): Promise<void> {
    this.isLoading.set(true);
    this.error.set(null);

    try {
      await this.schoolFacade.loadSchools();
      const schools = this.schoolFacade.schools();
      const schoolNameById = new Map(schools.map((school) => [school.id, school.name]));

      const trees = await Promise.all(
        schools.map(async (school) => {
          try {
            const spaces = await this.service.getSchoolTree(school.id);
            return spaces
              .filter((space) => !space.deletedAt)
              .map((space) => ({ schoolId: school.id, space }));
          } catch (error) {
            console.error(`Impossible de charger les espaces de l'école ${school.id}`, error);
            return [] as { schoolId: string; space: Space }[];
          }
        }),
      );

      const flatSpaces = trees.flat();
      const withManagers = await Promise.all(
        flatSpaces.map(async ({ space }) => {
          let directManager: SpaceMembership | null = null;
          let inheritedManagers: SpaceMembership[] = [];
          try {
            const managers = await this.service.getEffectiveManagers(space.id);
            directManager = managers.directManager;
            inheritedManagers = managers.inheritedManagers;
          } catch (error) {
            console.error(`Impossible de charger les managers de l'espace ${space.id}`, error);
          }

          return {
            ...space,
            schoolName: schoolNameById.get(space.schoolId) ?? 'École inconnue',
            directManagerUserId: directManager?.userId ?? null,
            directManagerLabel: directManager ? userLabel(directManager.user) : null,
            inheritedManagerUserIds: inheritedManagers.map((manager) => manager.userId),
            inheritedManagerLabels: inheritedManagers.map((manager) => userLabel(manager.user)),
          } satisfies SpaceListItem;
        }),
      );

      withManagers.sort((a, b) => {
        const bySchool = a.schoolName.localeCompare(b.schoolName, 'fr');
        if (bySchool !== 0) return bySchool;
        if (a.depth !== b.depth) return a.depth - b.depth;
        return a.name.localeCompare(b.name, 'fr');
      });

      this.spaces.set(withManagers);
    } catch (error) {
      console.error('Erreur lors du chargement des espaces:', error);
      this.error.set('Impossible de charger la liste des espaces.');
      this.spaces.set([]);
    } finally {
      this.isLoading.set(false);
    }
  }
}
