export type CmsEnvironment = "local" | "staging" | "production";

export function cmsEnvironment(input?: {
  vercelEnv?: string;
  appUrl?: string;
  nodeEnv?: string;
}): CmsEnvironment {
  const vercel = input?.vercelEnv ?? process.env.VERCEL_ENV;
  const url = input?.appUrl ?? process.env.NEXT_PUBLIC_APP_URL ?? "";
  const nodeEnv = input?.nodeEnv ?? process.env.NODE_ENV;

  if (vercel === "production") return "production";
  if (vercel === "preview" || vercel === "staging") return "staging";
  if (url.includes("localhost") || url.includes("127.0.0.1")) return "local";
  if (/staging|preview|stage\./i.test(url)) return "staging";
  if (nodeEnv === "production") return "production";
  return "local";
}

export function environmentLabel(environment: CmsEnvironment) {
  if (environment === "production") return "PRODUCTION";
  if (environment === "staging") return "STAGING";
  return "LOCAL";
}

export function environmentHint(environment: CmsEnvironment) {
  if (environment === "production") {
    return "Production. Actions here affect real viewers.";
  }
  if (environment === "staging") {
    return "Staging. This is not the live customer environment.";
  }
  return "Local. This is a development environment.";
}
