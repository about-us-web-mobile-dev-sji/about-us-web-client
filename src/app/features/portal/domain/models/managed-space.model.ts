/** Point d'entrée du portail : racine d'une école administrée ou espace géré (GET /spaces/managed). */
export interface ManagedSpace {
  id: string;
  schoolId: string;
  name: string;
  kind: 'SCHOOL_ROOT' | 'STANDARD';
  description: string | null;
}
