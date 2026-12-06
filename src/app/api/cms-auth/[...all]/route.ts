import { toNextJsHandler } from "better-auth/next-js";
import { cmsAuth } from "@/lib/cms-auth";

export const { GET, POST } = toNextJsHandler(cmsAuth);
