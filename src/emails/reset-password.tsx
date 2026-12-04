import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";

export function ResetPasswordEmail({
  name,
  url,
}: {
  name: string;
  url: string;
}) {
  return (
    <Html>
      <Head />
      <Preview>Reset your Tasiri House password</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Reset your password</Heading>
          <Text style={text}>Hi {name},</Text>
          <Text style={text}>
            We received a request to reset the password for your Tasiri House
            account. This link expires soon.
          </Text>
          <Section style={buttonSection}>
            <Button href={url} style={button}>
              Reset password
            </Button>
          </Section>
          <Text style={muted}>
            If you did not request this, you can ignore this email.
          </Text>
          <Text style={muted}>
            If the button does not work, paste this link into your browser:
          </Text>
          <Text style={link}>{url}</Text>
        </Container>
      </Body>
    </Html>
  );
}

const main = {
  backgroundColor: "#f6f7f9",
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif',
};

const container = {
  backgroundColor: "#ffffff",
  margin: "40px auto",
  padding: "32px",
  borderRadius: "12px",
  maxWidth: "520px",
};

const heading = {
  fontSize: "24px",
  margin: "0 0 16px",
};

const text = {
  fontSize: "15px",
  lineHeight: "24px",
  color: "#111827",
};

const muted = {
  ...text,
  color: "#6b7280",
  fontSize: "13px",
};

const link = {
  ...muted,
  wordBreak: "break-all" as const,
};

const buttonSection = {
  margin: "24px 0",
};

const button = {
  backgroundColor: "#111827",
  borderRadius: "8px",
  color: "#ffffff",
  display: "inline-block",
  fontSize: "14px",
  fontWeight: 600,
  padding: "12px 18px",
  textDecoration: "none",
};
