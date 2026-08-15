import "dotenv/config";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const rawPort = process.env.PORT ?? "4000";
const port = Number.parseInt(rawPort, 10);

if (Number.isNaN(port)) {
  throw new Error(`PORT must be a number, received "${rawPort}"`);
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port,
  clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
  databaseUrl: requireEnv("DATABASE_URL"),
};
