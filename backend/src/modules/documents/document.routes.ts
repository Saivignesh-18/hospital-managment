import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authenticate } from '../../middleware/auth.middleware';
import { resolveTenant } from '../../middleware/tenant.middleware';
import { requirePermission } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validation.middleware';
import { limiters } from '../../middleware/rateLimit.middleware';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok, created } from '../../utils/response';
import { ApiError } from '../../utils/ApiError';
import { env } from '../../config/env';
import { storageConfigured, presignUpload, presignDownload } from '../../utils/storage';

const router = Router();
router.use(authenticate, resolveTenant);

/**
 * Documents store METADATA only in Postgres. The binary lives in object
 * storage (S3-compatible). This endpoint registers metadata + returns a
 * pre-signed-style object key the client would upload to.
 */
const registerSchema = z.object({
  patientId: z.string().optional(),
  fileName: z.string().min(1).max(255),
  mimeType: z.string().min(1).max(120),
  size: z.number().int().min(1).max(50 * 1024 * 1024),
  category: z.string().max(60).optional(),
});

router.get(
  '/',
  limiters.read,
  requirePermission('documents:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const docs = await prisma.document.findMany({
      where: { tenantId: req.user!.tenantId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    ok(res, docs);
  }),
);

router.post(
  '/',
  limiters.upload,
  requirePermission('documents:create'),
  validate({ body: registerSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.user!.tenantId;
    const objectKey = `${tenantId}/${Date.now()}-${req.body.fileName.replace(/[^\w.-]/g, '_')}`;
    const doc = await prisma.document.create({
      data: {
        tenantId,
        patientId: req.body.patientId ?? null,
        objectKey,
        fileName: req.body.fileName,
        mimeType: req.body.mimeType,
        size: req.body.size,
        category: req.body.category,
      },
    });

    // Issue a real presigned PUT URL when object storage is configured;
    // otherwise return the object key (metadata-only fallback).
    const upload = storageConfigured
      ? { method: 'PUT' as const, url: await presignUpload(objectKey, req.body.mimeType), bucket: env.storage.bucket, objectKey, expiresIn: 900 }
      : { method: 'PUT' as const, bucket: env.storage.bucket, objectKey, note: 'Storage not configured — metadata only' };

    created(res, { document: doc, upload });
  }),
);

// Presigned download URL (only when storage is configured).
router.get(
  '/:id/download',
  limiters.read,
  requirePermission('documents:read'),
  asyncHandler(async (req: Request, res: Response) => {
    const doc = await prisma.document.findFirst({ where: { id: req.params.id, tenantId: req.user!.tenantId } });
    if (!doc) throw ApiError.notFound('Document not found');
    if (!storageConfigured) throw ApiError.badRequest('Object storage is not configured');
    const url = await presignDownload(doc.objectKey);
    ok(res, { url, fileName: doc.fileName, expiresIn: 900 });
  }),
);

export default router;
