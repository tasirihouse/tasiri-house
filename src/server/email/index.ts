import "server-only";

export {
  sendAuthEmail,
  sendEmail,
  type AuthEmailKind,
  type EmailDeliveryMode,
  type SendEmailInput,
} from "@/server/email/deliver";
