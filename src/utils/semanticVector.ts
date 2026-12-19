const DIM = 96;

const SYNONYMS: Record<string, string[]> = {
  afrotech: ['afro', 'tech', 'house', 'electronic', 'durban', 'club', 'synth', 'groove'],
  afrohouse: ['afro', 'house', 'deep', 'tribal', 'soulful', 'durban', 'percussion'],
  gqom: ['gqom', 'durban', 'bass', 'dark', 'club', 'southafrica', 'sa'],
  retro: ['retro', 'digital', 'analog', 'classic', 'vintage', '2026', 'album'],
  brand: ['sync', 'sponsor', 'campaign', 'commercial', 'expand', 'warren', 'brief', 'deal'],
  fnb: ['brand', 'sync', 'bank', 'commercial', 'corporate', 'uplifting'],
  spar: ['brand', 'sync', 'retail', 'uplifting', 'family', 'campaign'],
  hollard: ['brand', 'sync', 'insurance', 'mp3', 'delivery', 'expired', 'urgent'],
  hollywoodbets: ['brand', 'sync', 'sports', 'energy', 'campaign'],
  radio: ['plug', 'compiler', 'spin', 'airplay', 'metro', 'ukhozi', 'gagasi', 'yfm', 'pitch'],
  rights: ['samro', 'capasso', 'sampra', 'pro', 'splits', 'isrc', 'upc', 'composition', 'master'],
  royalty: ['royalties', 'payout', 'zar', 'statement', 'mtn', 'vodacom', 'telkom', 'connect', 'sakhile'],
  metadata: ['isrc', 'upc', 'splits', 'missing', 'meta', 'writer', 'pro', 'registration'],
  urgent: ['due', 'overdue', 'expired', 'priority', 'asap', 'followup', 'follow'],
  dj: ['curator', 'promoter', 'club', 'traxsource', 'beatport', 'mix', 'promo'],
};

function tokenize(text: string): string[] {
  const raw = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  const expanded: string[] = [];
  for (const tok of raw) {
    expanded.push(tok);
    if (SYNONYMS[tok]) {
      expanded.push(...SYNONYMS[tok]);
    }
  }
  return expanded;
}

function hashToken(token: string, seed = 0): number {
  let h = (2166136261 ^ seed) >>> 0;
  for (let i = 0; i < token.length; i++) {
    h ^= token.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

export function embedText(text: string): Float32Array {
  const vec = new Float32Array(DIM);
  const tokens = tokenize(text);
  for (const tok of tokens) {
    const h1 = hashToken(tok, 17);
    const h2 = hashToken(tok, 53);
    const idx1 = h1 % DIM;
    const sign1 = (h1 & 1) === 0 ? 1 : -1;
    vec[idx1] += sign1 * 1.0;

    const idx2 = h2 % DIM;
    const sign2 = (h2 & 2) === 0 ? 1 : -1;
    vec[idx2] += sign2 * 0.5;
  }
  // L2 normalize
  let sumSq = 0;
  for (let i = 0; i < DIM; i++) sumSq += vec[i] * vec[i];
  const norm = Math.sqrt(sumSq);
  if (norm > 0) {
    for (let i = 0; i < DIM; i++) vec[i] /= norm;
  }
  return vec;
}

export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    dot += a[i] * b[i];
  }
  return dot;
}

export function computeHybridScore(query: string, documentText: string): number {
  const qClean = query.trim().toLowerCase();
  if (!qClean) return 0;
  const dClean = documentText.toLowerCase();
  const qVec = embedText(qClean);
  const dVec = embedText(dClean);
  const cos = Math.max(0, cosineSimilarity(qVec, dVec));

  const qTerms = qClean.split(/\s+/).filter((t) => t.length >= 2);
  let exactHits = 0;
  for (const term of qTerms) {
    if (dClean.includes(term)) exactHits += 1;
  }
  const lexical = qTerms.length > 0 ? exactHits / qTerms.length : 0;
  const phraseBoost = dClean.includes(qClean) ? 0.18 : 0;

  return Math.min(100, Math.round((cos * 0.55 + lexical * 0.45 + phraseBoost) * 100));
}
