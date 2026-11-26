import Redis from "ioredis";

const RETRY_INTERVAL = 5000;

const redis = new Redis({
  host: process.env.REDIS_HOST || "localhost",
  port: Number(process.env.REDIS_PORT || 6379),
  password: process.env.REDIS_PASSWORD || undefined,

  lazyConnect: true,
  enableReadyCheck: false,
  maxRetriesPerRequest: 1,
  enableOfflineQueue: false,
  connectTimeout: 5000,

  // Disable ioredis automatic reconnect.
  // Reconnection is handled by connectRedis().
  retryStrategy: () => null,
});

// ==============================
// Redis Events
// ==============================

redis.on("ready", () => {
  console.log("[Redis] Connected");
});

// Prevent repeated error logs.
// Errors are handled centrally inside connectRedis().
redis.on("error", () => {});

// ==============================
// Helpers
// ==============================

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

// ==============================
// Connect Redis
// ==============================

export const connectRedis = async (): Promise<void> => {
  console.log("[Redis] Connecting...");

  let hasLoggedUnavailable = false;

  while (true) {
    try {
      if (redis.status === "wait" || redis.status === "end") {
        await redis.connect();
      }

      const result = await redis.ping();

      if (result !== "PONG") {
        throw new Error("Unexpected Redis PING response");
      }

      console.log("[Redis] Connection successful");

      return;
    } catch {
      // Close failed connection before retrying
      redis.disconnect();

      if (!hasLoggedUnavailable) {
        console.warn(
          `[Redis] Redis unavailable. Retrying every ${RETRY_INTERVAL / 1000} seconds...`,
        );

        hasLoggedUnavailable = true;
      }

      await sleep(RETRY_INTERVAL);
    }
  }
};

// ==============================
// Redis Status
// ==============================

export const isRedisConnected = (): boolean => {
  return redis.status === "ready";
};

export default redis;
