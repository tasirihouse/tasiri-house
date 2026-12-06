import { dash } from "@better-auth/infra";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { authBaseURL } from "@/lib/auth-base";
import { env } from "@/lib/env";
import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { sendAuthEmail } from "@/server/email";

export const auth = betterAuth({
  appName: "Tasiri House",
  // www is the host that serves this app. The apex domain 308s to www, and
  // the Better Auth dashboard does not follow that redirect.
  baseURL: authBaseURL,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  user: {
    additionalFields: {
      phone: {
        type: "string",
        required: false,
        input: true,
      },
      status: {
        type: "string",
        required: false,
        defaultValue: "ACTIVE",
        input: false,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    requireEmailVerification: true,
    password: {
      hash: hashPassword,
      verify: verifyPassword,
    },
    sendResetPassword: async ({ user, url }) => {
      // Fire-and-forget so timing does not reveal whether the account exists.
      void sendAuthEmail({
        kind: "password-reset",
        to: user.email,
        name: user.name,
        url,
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail: async ({ user, url }) => {
      void sendAuthEmail({
        kind: "email-verification",
        to: user.email,
        name: user.name,
        url,
      });
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 14, // 14 days
    updateAge: 60 * 60 * 24, // refresh expiry once per day of activity
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    // Memory counters reset per serverless isolate; database storage is shared.
    storage: "database",
    modelName: "rateLimit",
  },
  plugins: [
    twoFactor({
      issuer: "Tasiri House",
    }),
    dash({
      apiKey: env.BETTER_AUTH_API_KEY,
    }),
    nextCookies(), // must be last
  ],
});

export type Session = typeof auth.$Infer.Session;
