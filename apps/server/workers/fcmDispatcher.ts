import crypto from 'crypto';
import { serverEnv } from '../config/env.ts';

export interface FcmPushJob {
  id: string;
  targetUid: string;
  title: string;
  body: string;
  category: string;
  data?: Record<string, string>;
  queuedAt: string;
  attempts: number;
}

// Bounded async queue ready to drop in Cloud Pub/Sub or Kafka topic in distributed prod
const MAX_QUEUE_SIZE = 2000;
const queue: FcmPushJob[] = [];
let dispatchedCount = 0;

/**
 * Server-only FCM push dispatcher.
 * Clients never hold FCM server keys or dispatch pushes directly.
 */
export function enqueuePushNotification(params: {
  targetUid: string;
  title: string;
  body: string;
  category?: string;
  data?: Record<string, string>;
}): FcmPushJob {
  const job: FcmPushJob = {
    id: `fcm_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    targetUid: params.targetUid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128),
    title: params.title.trim().slice(0, 120),
    body: params.body.trim().slice(0, 240),
    category: (params.category || 'general').slice(0, 32),
    data: params.data,
    queuedAt: new Date().toISOString(),
    attempts: 0,
  };

  if (queue.length >= MAX_QUEUE_SIZE) {
    queue.shift();
  }
  queue.push(job);
  return job;
}

// Background worker draining the push queue cleanly without blocking HTTP threads
const drainTimer = setInterval(() => {
  const batch = queue.splice(0, 25);
  for (const job of batch) {
    job.attempts += 1;
    // Production integration point: POST to FCM HTTP v1 API using OAuth2 service token
    dispatchedCount += 1;
  }
}, 1000);
drainTimer.unref?.();

export function getFcmWorkerStats() {
  return {
    topic: serverEnv.pubsubTopics.notifications,
    pendingJobs: queue.length,
    dispatchedCount,
  };
}
