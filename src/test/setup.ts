process.env.SKIP_ENV_VALIDATION ??= "1";
process.env.DATABASE_URL ??=
  "postgresql://postgres:postgres@localhost:5432/tasiri_house_test";
process.env.DIRECT_URL ??=
  "postgresql://postgres:postgres@localhost:5432/tasiri_house_test";
process.env.BETTER_AUTH_SECRET ??= "test-secret-at-least-32-characters-long!!";
process.env.BETTER_AUTH_URL ??= "http://localhost:3000";
process.env.NEXT_PUBLIC_APP_URL ??= "http://localhost:3000";
process.env.EMAIL_FROM ??= "Test <test@example.com>";
process.env.EMAIL_DELIVERY ??= "console";
