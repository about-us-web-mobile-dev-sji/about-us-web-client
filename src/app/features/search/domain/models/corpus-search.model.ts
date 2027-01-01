/** Résultat de GET /search (cahier des charges §4.4) : documents par nom et passages par recherche hybride. */
export interface DocumentHit {
  id: string;
  nom: string;
  url: string;
  version: string;
  categorie: 'photo' | 'document' | 'pdf';
  typeFichier: string;
  espaceId: string;
  createdAt: string;
}

export interface PassageHit {
  resourceId: string;
  espaceId: string;
  version: number;
  page: number;
  text: string;
  nom?: string;
}

export interface CorpusSearchResult {
  documents: DocumentHit[];
  passages: PassageHit[];
}

export interface CorpusSearchQuery {
  q: string;
  categorie?: DocumentHit['categorie'] | null;
  limit?: number;
}
