import { betterAuth } from "better-auth/minimal";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { apiKey } from "better-auth/plugins";
import { db } from "@/lib/db";
import { env } from "@/lib/config/env";
import { user, session, account, verification, apikey } from "@/lib/db/schema/auth";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: user,
      session: session,
      account: account,
      verification: verification,
      apikey: apikey,
    },
  }),
  advanced: {
    database: {
      generateId: "uuid",
    }
  },
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL || env.NEXT_PUBLIC_APP_URL || "http://localhost:3001",
  plugins: [
    apiKey({
      enableMetadata: true,
    }),
  ],
});

