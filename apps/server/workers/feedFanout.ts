import { publishRealtimeEvent } from '../sockets/realtimeGateway.ts';
import { enqueuePushNotification } from './fcmDispatcher.ts';
import { serverEnv } from '../config/env.ts';

export interface FanoutEvent {
  authorId: string;
  contentType: 'post' | 'short' | 'live';
  contentId: string;
  summary: string;
  followerIds: string[];
}

let fanoutEventsProcessed = 0;

/**
 * Asynchronous feed fan-out worker (push-on-write for small/medium graphs;
 * hybrid pull-on-read for celebrity accounts >10k followers in distributed prod).
 */
export async function dispatchFeedFanout(event: FanoutEvent): Promise<{ fannedOutTo: number }> {
  const boundedFollowers = event.followerIds
    .map((id) => id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128))
    .filter(Boolean)
    .slice(0, 500);

  await Promise.allSettled(
    boundedFollowers.map(async (followerId) => {
      await publishRealtimeEvent(`notifications:${followerId}`, 'notification', {
        title: `New ${event.contentType} from ${event.authorId}`,
        subtitle: event.summary.slice(0, 180),
        category: 'mention',
        contentId: event.contentId,
      });
      enqueuePushNotification({
        targetUid: followerId,
        title: `New ${event.contentType} on hugei`,
        body: event.summary.slice(0, 180),
        category: event.contentType,
        data: { contentId: event.contentId },
      });
    })
  );

  fanoutEventsProcessed += 1;
  return { fannedOutTo: boundedFollowers.length };
}

export function getFanoutStats() {
  return {
    notificationsTopic: serverEnv.pubsubTopics.notifications,
    moderationTopic: serverEnv.pubsubTopics.moderation,
    mediaTranscodeTopic: serverEnv.pubsubTopics.mediaTranscode,
    fanoutEventsProcessed,
  };
}
