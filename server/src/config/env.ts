import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();
const envSchema = z.object({
  NODE_ENV: z.enum([
    'development',
    'production',
    'test'
  ]).default('development'),

  PORT: z.coerce.number().default(4000),

  CLIENT_ORIGIN: z.string().url(),

  MONGODB_URI: z.string().min(1)
});

export const env = envSchema.parse(process.env);