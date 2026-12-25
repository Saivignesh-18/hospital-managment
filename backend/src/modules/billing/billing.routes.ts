import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authenticate } from '../../middleware/auth.middleware';
import { resolveTenant } from '../../middleware/tenant.middleware';
import { requirePermission } from '../../middleware/rbac.middleware';
import { validate } from '../../middleware/validation.middleware';
import { limiters } from '../../middleware/rateLimit.middleware';
import { asyncHandler } from '../../utils/asyncHandler';
import { ok, created, paginated } from '../../utils/response';
import { ApiError } from '../../utils/ApiError';
import { paginationQuerySchema, toSkipTake } from '../../utils/pagination';
import { audit } from '../../utils/audit';
import { publishDomainEvent } from '../../services/event.service';

const router = Router();
router.use(authenticate, resolveTenant);

const idParam = z.object({ id: z.string().min(1) });

const createInvoiceSchema = z.object({
  patientId: z.string().min(1),
  dueDate: z.coerce.date().optional(),
  taxRate: z.number().min(0).max(1).optional(),
  items: z
    .array(
      z.object({
        description: z.string().min(1).max(200),
        quantity: z.number().int().min(1).default(1),
        unitPrice: z.number().min(0),
      }),
    )
    .min(1),
});

const createPaymentSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.number().min(0.01),
  method: z.enum(['CASH', 'CARD', 'UPI', 'INSURANCE', 'BANK_TRANSFER']).default('CASH'),
  reference: z.string().max(120).optional(),
});

// ---- invoices ----
router.get(
  '/invoices',
  limiters.read,
  requirePermission('billing:read'),
  validate({ query: paginationQuerySchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const q = req.query as unknown as { page: number; pageSize: number };
    const { skip, take } = toSkipTake(q.page, q.pageSize);
    // PATIENT may only see their own invoices.
    const scope = req.user!.role === 'PATIENT' ? (req.user!.patientId ?? '__none__') : undefined;
    const where = { tenantId: req.user!.tenantId, ...(scope !== undefined ? { patientId: scope } : {}) };
    const [items, total] = await Promise.all([
      prisma.invoice.findMany({ where, skip, take, orderBy: { createdAt: 'desc' }, include: { patient: { select: { name: true } }, items: true } }),
      prisma.invoice.count({ where }),
    ]);
    paginated(res, items, { page: q.page, pageSize: q.pageSize, total });
  }),
);

router.get(
  '/invoices/:id',
  limiters.read,
  requirePermission('billing:read'),
  validate({ params: idParam }),
  asyncHandler(async (req: Request, res: Response) => {
    const scope = req.user!.role === 'PATIENT' ? (req.user!.patientId ?? '__none__') : undefined;
    const invoice = await prisma.invoice.findFirst({
      where: { id: req.params.id, tenantId: req.user!.tenantId, ...(scope !== undefined ? { patientId: scope } : {}) },
      include: { patient: true, items: true, payments: true },
    });
    if (!invoice) throw ApiError.notFound('Invoice not found');
    ok(res, invoice);
  }),
);

router.post(
  '/invoices',
  limiters.write,
  requirePermission('billing:create'),
  validate({ body: createInvoiceSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.user!.tenantId;
    // verify patient is in this tenant (isolation)
    const patient = await prisma.patient.findFirst({ where: { id: req.body.patientId, tenantId } });
    if (!patient) throw ApiError.badRequest('Patient not found in this hospital');

    const subtotal = req.body.items.reduce((s: number, i: { quantity: number; unitPrice: number }) => s + i.quantity * i.unitPrice, 0);
    const tax = Math.round(subtotal * (req.body.taxRate ?? 0.05) * 100) / 100;
    const total = subtotal + tax;
    const count = await prisma.invoice.count({ where: { tenantId } });
    const number = `${req.user!.tenantId.slice(-4).toUpperCase()}-INV-${1000 + count + 1}`;

    const invoice = await prisma.invoice.create({
      data: {
        tenantId,
        patientId: patient.id,
        number,
        status: 'ISSUED',
        subtotal,
        tax,
        total,
        dueDate: req.body.dueDate,
        items: {
          create: req.body.items.map((i: { description: string; quantity: number; unitPrice: number }) => ({
            description: i.description,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
            amount: i.quantity * i.unitPrice,
          })),
        },
      },
      include: { items: true },
    });

    audit({ tenantId, userId: req.user!.id, action: 'invoice.created', resource: 'invoice', resourceId: invoice.id, requestId: req.requestId });
    await publishDomainEvent({
      tenantId,
      event: 'invoice.created',
      payload: { id: invoice.id, number: invoice.number, total },
      notify: { type: 'BILLING', title: 'Invoice created', message: `Invoice ${invoice.number} for ${patient.name}.` },
    });
    created(res, invoice);
  }),
);

// ---- payments ----
router.post(
  '/payments',
  limiters.write,
  requirePermission('billing:create'),
  validate({ body: createPaymentSchema }),
  asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.user!.tenantId;
    const invoice = await prisma.invoice.findFirst({ where: { id: req.body.invoiceId, tenantId } });
    if (!invoice) throw ApiError.notFound('Invoice not found');

    const payment = await prisma.payment.create({
      data: { tenantId, invoiceId: invoice.id, amount: req.body.amount, method: req.body.method, reference: req.body.reference, status: 'COMPLETED' },
    });

    const newPaid = Number(invoice.amountPaid) + Number(req.body.amount);
    const status = newPaid >= Number(invoice.total) ? 'PAID' : 'PARTIALLY_PAID';
    await prisma.invoice.update({ where: { id: invoice.id }, data: { amountPaid: newPaid, status } });

    audit({ tenantId, userId: req.user!.id, action: 'payment.created', resource: 'payment', resourceId: payment.id, requestId: req.requestId });
    await publishDomainEvent({
      tenantId,
      event: 'payment.completed',
      payload: { id: payment.id, invoiceId: invoice.id, amount: Number(req.body.amount) },
      notify: { type: 'BILLING', title: 'Payment received', message: `Payment of ${req.body.amount} recorded.` },
    });
    created(res, { payment, invoiceStatus: status });
  }),
);

export default router;
