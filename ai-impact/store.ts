import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { CodeChunk, CodeLayer, chunkRepository } from './chunker.js';
import { cosineSimilarity, embedText } from './embedder.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_STORE_PATH = path.join(__dirname, '.vector-store.json');

export interface StoredChunk extends CodeChunk {
  hash: string;
  embedding: number[];
}

export interface VectorStoreData {
  updatedAt: string;
  chunks: StoredChunk[];
}

export interface SearchOptions {
  layers?: CodeLayer[];
  minScore?: number;
  maxResults?: number;
}

export interface SearchMatch {
  chunk: Omit<StoredChunk, 'embedding'>;
  score: number;
}

function hashText(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);
}

export function loadStore(storePath = DEFAULT_STORE_PATH): VectorStoreData {
  if (!fs.existsSync(storePath)) {
    return { updatedAt: '', chunks: [] };
  }
  return JSON.parse(fs.readFileSync(storePath, 'utf-8')) as VectorStoreData;
}

export async function buildOrUpdateStore(
  repoRoot: string,
  storePath = DEFAULT_STORE_PATH
): Promise<{ total: number; embedded: number; reused: number }> {
  const existing = loadStore(storePath);
  const existingById = new Map<string, StoredChunk>(
    existing.chunks.map((c) => [c.id, c])
  );

  const freshChunks = chunkRepository(repoRoot);
  const nextChunks: StoredChunk[] = [];
  let embedded = 0;
  let reused = 0;

  for (const chunk of freshChunks) {
    const hash = hashText(chunk.embeddingText);
    const cached = existingById.get(chunk.id);

    if (cached && cached.hash === hash && cached.embedding.length > 0) {
      nextChunks.push({ ...chunk, hash, embedding: cached.embedding });
      reused++;
    } else {
      const embedding = await embedText(chunk.embeddingText);
      nextChunks.push({ ...chunk, hash, embedding });
      embedded++;
    }
  }

  const storeData: VectorStoreData = {
    updatedAt: new Date().toISOString(),
    chunks: nextChunks,
  };

  fs.writeFileSync(storePath, JSON.stringify(storeData, null, 2), 'utf-8');
  return { total: nextChunks.length, embedded, reused };
}

export async function searchStore(
  queryText: string,
  options: SearchOptions = {},
  storePath = DEFAULT_STORE_PATH
): Promise<SearchMatch[]> {
  const { layers, minScore = 0.45, maxResults = 15 } = options;
  const store = loadStore(storePath);
  if (store.chunks.length === 0) return [];

  const queryEmbedding = await embedText(queryText);

  const candidates = layers && layers.length > 0
    ? store.chunks.filter((c) => layers.includes(c.layer))
    : store.chunks;

  const matches: SearchMatch[] = [];

  for (const item of candidates) {
    const score = cosineSimilarity(queryEmbedding, item.embedding);
    if (score >= minScore) {
      const { embedding: _ignored, ...chunkWithoutVector } = item;
      matches.push({ chunk: chunkWithoutVector, score });
    }
  }

  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, maxResults);
}
