import { DeleteObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { s3Client, S3_BUCKET } from "../../config/s3";

import redis from "../../config/redis";

import { MEDIA_URL_CACHE_PREFIX } from "./constants";

import { mediaConfig } from "./config";

export const getMediaUrl = async (storageKey: string): Promise<string> => {
  const cacheKey = `${MEDIA_URL_CACHE_PREFIX}${storageKey}`;

  const cachedUrl = await redis.get(cacheKey);

  if (cachedUrl) {
    return cachedUrl;
  }

  const url = await getSignedUrl(
    s3Client,
    new GetObjectCommand({
      Bucket: S3_BUCKET,
      Key: storageKey,
    }),
    {
      expiresIn: mediaConfig.presignedGetExpiresIn,
    },
  );

  await redis.set(cacheKey, url, "EX", mediaConfig.presignedGetCacheTtl);

  return url;
};

export const deleteMediaFile = async (storageKey: string): Promise<void> => {
  await s3Client.send(
    new DeleteObjectCommand({
      Bucket: S3_BUCKET,
      Key: storageKey,
    }),
  );

  await redis.del(`${MEDIA_URL_CACHE_PREFIX}${storageKey}`);
};
