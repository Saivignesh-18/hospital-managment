import { Router } from 'express';
import { authController } from './auth.controller';
import { validate } from '../../middleware/validation.middleware';
import { authenticate } from '../../middleware/auth.middleware';
import { limiters } from '../../middleware/rateLimit.middleware';
import { registerSchema, loginSchema, refreshSchema, forgotPasswordSchema, resetPasswordSchema } from './auth.schema';

const router = Router();

router.post('/register', limiters.register, validate({ body: registerSchema }), authController.register);
router.post('/login', limiters.login, validate({ body: loginSchema }), authController.login);
router.post('/refresh', limiters.refresh, validate({ body: refreshSchema }), authController.refresh);
router.post('/forgot-password', limiters.forgotPassword, validate({ body: forgotPasswordSchema }), authController.forgotPassword);
router.post('/reset-password', limiters.forgotPassword, validate({ body: resetPasswordSchema }), authController.resetPassword);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.me);

export default router;
