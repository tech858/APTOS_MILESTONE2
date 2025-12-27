import { env } from '@/lib/config/env';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/shared/db/schema.ts',
  out: './src/shared/db/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: env.DATABASE_URL,
    // host: env.DATABASE_HOST,
    // port: env.DATABASE_PORT,
    // user: env.DATABASE_USER,
    // password: env.DATABASE_PASS, 
    // database: env.DATABASE_DB,
    // ssl: 'require'
  }
});