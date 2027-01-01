/** Documents d'un espace (GET /mediatheque?espaceId=…), cahier des charges §4.1. */
export type MediaCategorie = 'photo' | 'document' | 'pdf';

/** État de traitement renvoyé par le backend (cahier des charges §3.1). */
export type IndexingState = 'pending' | 'processing' | 'indexed' | 'failed' | 'deleted' | 'unknown';

export interface MediaItem {
  id: string;
  nom: string;
  url: string;
  taille: number;
  typeFichier: string;
  categorie: MediaCategorie;
  createdAt: string;
  espaceId: string;
  version?: string;
  indexing?: { status: IndexingState; error?: string | null };
}

/** Documents d'un espace parent, visibles en lecture depuis l'espace courant. */
export interface InheritedMedia {
  spaceId: string;
  spaceName: string;
  items: MediaItem[];
}

export interface ImportFromUrlCommand {
  nom: string;
  categorie: MediaCategorie;
  sourceUrl: string;
  espaceId: string;
}

export interface ImportLocalCommand {
  nom: string;
  categorie: MediaCategorie;
  fileName: string;
  mimeType: string;
  contentBase64: string;
  espaceId: string;
}
