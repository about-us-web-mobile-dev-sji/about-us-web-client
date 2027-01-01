/** Versions d'un document (GET /mediatheque/:id/versions), §4.1 et §4.5. */
export interface MediaVersionEntry {
  version: string;
  nom: string;
  url: string;
  taille: number;
  /** Date de dépôt de cette version. */
  createdAt: string;
  /** Date à laquelle elle a été remplacée ; absente pour la version courante. */
  replacedAt?: string;
}

export interface MediaVersions {
  current: MediaVersionEntry;
  previous: MediaVersionEntry[];
}

export interface ReplaceMediaCommand {
  categorie: 'photo' | 'document' | 'pdf';
  fileName: string;
  mimeType: string;
  contentBase64: string;
}
