import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { authBaseURL } from "@/lib/auth-base";
import { env } from "@/lib/env";
import { hashPassword, verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { sendAuthEmail } from "@/server/email";

/**
 * Staff authentication. This is a second Better Auth instance with its own
 * tables and cookie, so a viewer session cannot open the CMS.
 * Public sign-up is disabled. Accounts are created only from an invite.
 */
export const cmsAuth = betterAuth({
  appName: "Tasiri CMS",
  baseURL: authBaseURL,
  basePath: "/api/cms-auth",
  secret: env.BETTER_AUTH_SECRET,
  advanced: {
    cookiePrefix: "tasiri-cms",
  },
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  user: {
    modelName: "staffUser",
    additionalFields: {
      status: {
        type: "string",
        required: false,
        defaultValue: "ACTIVE",
        input: false,
      },
    },
  },
  session: {
    modelName: "staffSession",
    expiresIn: 60 * 60 * 12,
    updateAge: 60 * 60,
  },
  account: {
    modelName: "staffAccount",
  },
  verification: {
    modelName: "staffVerification",
  },
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 10,
    requireEmailVerification: true,
    password: {
      hash: hashPassword,
      verify: verifyPassword,
    },
    sendResetPassword: async ({ user, url }) => {
      void sendAuthEmail({
        kind: "cms-password-reset",
        to: user.email,
        name: user.name,
        url,
      });
    },
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 20,
    storage: "database",
    modelName: "staffRateLimit",
  },
  plugins: [
    twoFactor({
      issuer: "Tasiri CMS",
    }),
    nextCookies(),
  ],
});

export type CmsSession = typeof cmsAuth.$Infer.Session;
