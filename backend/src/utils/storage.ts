import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../config/env';

// Object storage is optional. When credentials are present we issue presigned
// S3 URLs (works with AWS S3 or any S3-compatible service like MinIO/R2).
export const storageConfigured = !!(env.storage.accessKey && env.storage.secretKey && env.storage.bucket);

let client: S3Client | null = null;
function getClient(): S3Client {
  if (!client) {
    client = new S3Client({
      region: env.storage.region,
      endpoint: env.storage.endpoint || undefined,
      forcePathStyle: !!env.storage.endpoint, // needed for MinIO / R2
      credentials: { accessKeyId: env.storage.accessKey, secretAccessKey: env.storage.secretKey },
    });
  }
  return client;
}

export function presignUpload(objectKey: string, contentType: string, expiresIn = 900) {
  const cmd = new PutObjectCommand({ Bucket: env.storage.bucket, Key: objectKey, ContentType: contentType });
  return getSignedUrl(getClient(), cmd, { expiresIn });
}

export function presignDownload(objectKey: string, expiresIn = 900) {
  const cmd = new GetObjectCommand({ Bucket: env.storage.bucket, Key: objectKey });
  return getSignedUrl(getClient(), cmd, { expiresIn });
}
