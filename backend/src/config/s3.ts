import { S3Client } from "@aws-sdk/client-s3";

const region = process.env.AWS_REGION;
const bucket = process.env.AWS_S3_BUCKET;

if (!region) {
  throw new Error("AWS_REGION is not configured");
}

if (!bucket) {
  throw new Error("AWS_S3_BUCKET is not configured");
}

export const s3Client = new S3Client({ region });
export const S3_BUCKET = bucket;
