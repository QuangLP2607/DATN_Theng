import { randomUUID } from "node:crypto";

import redis from "../../config/redis";

import { MEDIA_SESSION_PREFIX } from "./constants";

import { mediaConfig } from "./config";

import type { CreateMediaSessionOptions, MediaSession } from "./types";

const getSessionKey = (id: string): string => `${MEDIA_SESSION_PREFIX}${id}`;

export const createMediaSession = async <T>(
  options: CreateMediaSessionOptions<T>,
): Promise<MediaSession<T>> => {
  const id = options.id ?? randomUUID();
  const ttl = options.ttl ?? mediaConfig.sessionTtl;

  const session: MediaSession<T> = {
    id,
    data: options.data,
    expiresAt: Date.now() + ttl * 1000,
  };

  await redis.set(getSessionKey(id), JSON.stringify(session), "EX", ttl);

  return session;
};

export const getMediaSession = async <T>(
  id: string,
): Promise<MediaSession<T> | null> => {
  const value = await redis.get(getSessionKey(id));

  if (!value) {
    return null;
  }

  return JSON.parse(value) as MediaSession<T>;
};

export const deleteMediaSession = async (id: string): Promise<void> => {
  await redis.del(getSessionKey(id));
};

export const refreshMediaSession = async (
  id: string,
  ttl: number = mediaConfig.sessionTtl,
): Promise<boolean> => {
  const result = await redis.expire(getSessionKey(id), ttl);

  return result === 1;
};
