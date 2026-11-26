const getPositiveInteger = (key: string): number => {
  const value = process.env[key];

  if (!value) {
    throw new Error(`[Media] Missing environment variable: ${key}`);
  }

  const parsed = Number(value);

  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`[Media] Invalid environment variable: ${key}`);
  }

  return parsed;
};

const maxFileSize = getPositiveInteger("MAX_FILE_SIZE");
const sessionTtl = getPositiveInteger("UPLOAD_SESSION_TTL_SECONDS");
const presignedPostExpiresIn = getPositiveInteger(
  "S3_PRESIGNED_POST_EXPIRES_SECONDS",
);
const presignedGetExpiresIn = getPositiveInteger(
  "S3_PRESIGNED_GET_EXPIRES_SECONDS",
);

const cacheBufferSeconds = 300;

if (presignedGetExpiresIn <= cacheBufferSeconds) {
  throw new Error(
    "[Media] S3_PRESIGNED_GET_EXPIRES_SECONDS must be greater than 300 seconds.",
  );
}

export const mediaConfig = {
  maxFileSize,
  sessionTtl,
  presignedPostExpiresIn,
  presignedGetExpiresIn,

  presignedGetCacheTtl: presignedGetExpiresIn - cacheBufferSeconds,
};
