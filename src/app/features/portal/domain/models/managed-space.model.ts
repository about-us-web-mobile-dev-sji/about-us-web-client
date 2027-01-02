/** Point d'entrée du portail : racine d'une école administrée ou espace géré (GET /spaces/managed). */
export interface ManagedSpace {
  id: string;
  schoolId: string;
  name: string;
  kind: 'SCHOOL_ROOT' | 'STANDARD';
  /**
   * Racine d'une école que l'utilisateur administre. Faux pour un espace géré, même la
   * racine d'une école dont il n'est que gérant. Absent d'une ancienne API : le type décide.
   */
  administered?: boolean;
  description: string | null;
}
