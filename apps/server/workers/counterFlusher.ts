/**
 * Distributed sharded counter service & periodic batch flusher.
 * Distributes hot write contention (viral likes, views, follower counts)
 * across N shards per entity key to stay well below Firestore's 1 write/sec/doc limit.
 */

export const DEFAULT_SHARD_COUNT = 16;

interface EntityShardBucket {
  shardCount: number;
  baseValue: number;
  shards: number[];
  dirty: boolean;
  lastUpdatedAt: number;
}

const counters = new Map<string, EntityShardBucket>();
const likedByActor = new Map<string, Set<string>>();

let flushedBatches = 0;
let lastFlushAt: string | null = null;

function ensureBucket(key: string, baseValue = 0, shardCount = DEFAULT_SHARD_COUNT): EntityShardBucket {
  let bucket = counters.get(key);
  if (!bucket) {
    bucket = {
      shardCount,
      baseValue: Math.max(0, Math.floor(baseValue)),
      shards: new Array<number>(shardCount).fill(0),
      dirty: false,
      lastUpdatedAt: Date.now(),
    };
    counters.set(key, bucket);
  }
  return bucket;
}

function pickShard(actorId: string, shardCount: number): number {
  let hash = 0;
  for (let i = 0; i < actorId.length; i++) {
    hash = (hash * 31 + actorId.charCodeAt(i)) >>> 0;
  }
  return hash % shardCount;
}

export function incrementShardedCounter(
  namespace: 'post_likes' | 'short_views' | 'followers',
  entityId: string,
  actorId: string,
  delta: number,
  baseValue = 0
): number {
  const key = `${namespace}:${entityId}`;
  const bucket = ensureBucket(key, baseValue);
  const shardIdx = pickShard(actorId, bucket.shardCount);
  bucket.shards[shardIdx] += delta;
  bucket.dirty = true;
  bucket.lastUpdatedAt = Date.now();
  return getShardedCount(namespace, entityId, baseValue);
}

export function getShardedCount(
  namespace: 'post_likes' | 'short_views' | 'followers',
  entityId: string,
  baseValue = 0
): number {
  const key = `${namespace}:${entityId}`;
  const bucket = ensureBucket(key, baseValue);
  const deltaSum = bucket.shards.reduce((acc, v) => acc + v, 0);
  return Math.max(0, bucket.baseValue + deltaSum);
}

/**
 * Idempotent like toggle backed by distributed sharded counters.
 */
export function toggleShardedPostLike(
  postId: string,
  actorId: string,
  baseCount = 0
): { liked: boolean; likesCount: number; shard: number } {
  const key = `post_likes:${postId}`;
  ensureBucket(key, baseCount);

  let set = likedByActor.get(postId);
  if (!set) {
    set = new Set<string>();
    likedByActor.set(postId, set);
  }

  let liked: boolean;
  if (set.has(actorId)) {
    set.delete(actorId);
    incrementShardedCounter('post_likes', postId, actorId, -1, baseCount);
    liked = false;
  } else {
    set.add(actorId);
    incrementShardedCounter('post_likes', postId, actorId, 1, baseCount);
    liked = true;
  }

  return {
    liked,
    likesCount: getShardedCount('post_likes', postId, baseCount),
    shard: pickShard(actorId, DEFAULT_SHARD_COUNT),
  };
}

/**
 * Periodic batch flusher that folds dirty shard deltas into baseValue
 * (in production, writes consolidated totals to Firestore / BigQuery asynchronously).
 */
export function flushDirtyCounters(): number {
  let flushed = 0;
  for (const bucket of counters.values()) {
    if (!bucket.dirty) continue;
    const sum = bucket.shards.reduce((acc, v) => acc + v, 0);
    bucket.baseValue = Math.max(0, bucket.baseValue + sum);
    bucket.shards.fill(0);
    bucket.dirty = false;
    flushed += 1;
  }
  if (flushed > 0) {
    flushedBatches += 1;
    lastFlushAt = new Date().toISOString();
  }
  return flushed;
}

const flushTimer = setInterval(() => {
  flushDirtyCounters();
}, 30_000);
flushTimer.unref?.();

export function getCounterFlusherStats() {
  return {
    trackedEntities: counters.size,
    shardCount: DEFAULT_SHARD_COUNT,
    flushedBatches,
    lastFlushAt,
  };
}
