export type XApiMode = "mock" | "playground" | "production";

export class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigurationError";
  }
}

const xApiModes = new Set<XApiMode>(["mock", "playground", "production"]);

export function getXApiMode(): XApiMode {
  const value = process.env.X_API_MODE?.toLowerCase();

  if (value && xApiModes.has(value as XApiMode)) {
    return value as XApiMode;
  }

  return "mock";
}

export function getOptionalEnv(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim().length > 0 ? value : undefined;
}

export function getRequiredEnv(name: string): string {
  const value = getOptionalEnv(name);

  if (!value) {
    throw new ConfigurationError(`Missing required environment variable: ${name}`);
  }

  return value;
}

export type EnvCheck = {
  name: string;
  configured: boolean;
  requiredFor: string;
};

export function getEnvironmentChecklist(): EnvCheck[] {
  return [
    {
      name: "DATABASE_URL",
      configured: Boolean(getOptionalEnv("DATABASE_URL")),
      requiredFor: "Neon persistence and duplicate prevention",
    },
    {
      name: "X_API_MODE",
      configured: Boolean(getOptionalEnv("X_API_MODE")),
      requiredFor: "Switching between mock, playground, and production X modes",
    },
    {
      name: "X_API_BASE_URL",
      configured: Boolean(getOptionalEnv("X_API_BASE_URL")),
      requiredFor: "Future X client abstraction",
    },
    {
      name: "X_BEARER_TOKEN",
      configured: Boolean(getOptionalEnv("X_BEARER_TOKEN")),
      requiredFor: "Future authenticated X API calls",
    },
    {
      name: "X_CLIENT_ID",
      configured: Boolean(getOptionalEnv("X_CLIENT_ID")),
      requiredFor: "Future X OAuth setup",
    },
    {
      name: "X_CLIENT_SECRET",
      configured: Boolean(getOptionalEnv("X_CLIENT_SECRET")),
      requiredFor: "Future X OAuth setup",
    },
    {
      name: "X_WEBHOOK_SECRET",
      configured: Boolean(getOptionalEnv("X_WEBHOOK_SECRET")),
      requiredFor: "X webhook CRC/signature validation",
    },
    {
      name: "SLACK_BOT_TOKEN",
      configured: Boolean(getOptionalEnv("SLACK_BOT_TOKEN")),
      requiredFor: "Sending Slack notifications",
    },
    {
      name: "SLACK_SIGNING_SECRET",
      configured: Boolean(getOptionalEnv("SLACK_SIGNING_SECRET")),
      requiredFor: "Slack interactive callback verification",
    },
    {
      name: "SLACK_CHANNEL_ID",
      configured: Boolean(getOptionalEnv("SLACK_CHANNEL_ID")),
      requiredFor: "Slack notification destination",
    },
    {
      name: "REVIEWS_BASIC_AUTH_USERNAME",
      configured: Boolean(getOptionalEnv("REVIEWS_BASIC_AUTH_USERNAME")),
      requiredFor: "Protecting the internal /reviews dashboard",
    },
    {
      name: "REVIEWS_BASIC_AUTH_PASSWORD",
      configured: Boolean(getOptionalEnv("REVIEWS_BASIC_AUTH_PASSWORD")),
      requiredFor: "Protecting the internal /reviews dashboard",
    },
    {
      name: "MOCK_WEBHOOK_SECRET",
      configured: Boolean(getOptionalEnv("MOCK_WEBHOOK_SECRET")),
      requiredFor: "Protecting mock webhook calls in production",
    },
  ];
}
