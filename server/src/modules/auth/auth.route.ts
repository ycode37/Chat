import { Router } from 'express';
import {
  LoginHandler,
  CurrentSessionHandler,
  RegisterHandler,
  ResendRegistrationOtpHandler,
  VerifyRegistrationOtpHandler,
} from './auth.controller';

const router = Router();

router.post('/register', RegisterHandler);

router.post('/verify-otp', VerifyRegistrationOtpHandler);

router.post('/resend-otp', ResendRegistrationOtpHandler);

router.post('/login', LoginHandler);

router.get('/session', CurrentSessionHandler);

export default router;