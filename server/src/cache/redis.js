import { createClient } from 'redis';

let client = null;
let connectPromise = null;
let hasLoggedError = false;

async function getRedisClient() {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    return null;
  }

  if (client && client.isOpen) {
    return client;
  }

  if (!connectPromise) {
    const nextClient = createClient({
      url: redisUrl,
      socket: {
        connectTimeout: 3000,
      },
    });

    nextClient.on('error', (err) => {
      if (!hasLoggedError) {
        console.warn('Redis unavailable, falling back to PostgreSQL:', err.message);
        hasLoggedError = true;
      }
    });

    connectPromise = nextClient
      .connect()
      .then(() => {
        hasLoggedError = false;
        client = nextClient;
        return client;
      })
      .catch((err) => {
        if (!hasLoggedError) {
          console.warn('Redis connection failed, falling back to PostgreSQL:', err.message);
          hasLoggedError = true;
        }
        connectPromise = null;
        return null;
      });
  }

  return connectPromise;
}

const REPORTS_TTL_SECONDS = 600;

export function buildReportCacheKey(userId, date) {
  return `reports:${userId}:${date}`;
}

export async function getCachedReport(userId, date) {
  try {
    const redis = await getRedisClient();
    if (!redis) return null;

    const raw = await redis.get(buildReportCacheKey(userId, date));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function setCachedReport(userId, date, payload) {
  try {
    const redis = await getRedisClient();
    if (!redis) return;

    await redis.set(buildReportCacheKey(userId, date), JSON.stringify(payload), {
      EX: REPORTS_TTL_SECONDS,
    });
  } catch {
    // Graceful fallback when Redis is unavailable
  }
}

export async function invalidateUserReports(userId) {
  try {
    const redis = await getRedisClient();
    if (!redis) return;

    const pattern = `reports:${userId}:*`;
    const keysToDelete = [];

    for await (const key of redis.scanIterator({ MATCH: pattern, COUNT: 100 })) {
      keysToDelete.push(key);
    }

    if (keysToDelete.length > 0) {
      await redis.del(keysToDelete);
    }
  } catch {
    // Graceful fallback when Redis is unavailable
  }
}

export async function closeRedis() {
  try {
    if (client && client.isOpen) {
      await client.quit();
    }
  } catch {
    // Ignore close errors
  } finally {
    client = null;
    connectPromise = null;
  }
}
