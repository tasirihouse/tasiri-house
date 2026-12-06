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

export function StaffInviteEmail({ name, url }: { name: string; url: string }) {
  return (
    <Html>
      <Head />
      <Preview>Set up your Tasiri CMS account</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>{"You're invited to the CMS"}</Heading>
          <Text style={text}>Hi {name},</Text>
          <Text style={text}>
            A platform admin invited you to the Tasiri House CMS. This is
            separate from a viewer account. The link expires in 7 days.
          </Text>
          <Section style={buttonSection}>
            <Button href={url} style={button}>
              Accept invite
            </Button>
          </Section>
          <Text style={muted}>
            If you were not expecting this, you can ignore this email.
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

const heading = { fontSize: "24px", margin: "0 0 16px" };

const text = {
  fontSize: "15px",
  lineHeight: "24px",
  color: "#111827",
};

const muted = { ...text, color: "#6b7280", fontSize: "13px" };

const link = { ...muted, wordBreak: "break-all" as const };

const buttonSection = { margin: "24px 0" };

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
