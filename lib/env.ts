/** Typed access to environment variables with clear errors when missing. */

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. Add it to .env.local (see .env.example).`,
    );
  }
  return value;
}

export function optionalEnv(name: string, fallback = ""): string {
  return process.env[name] ?? fallback;
}

/** The single user this Life OS instance belongs to. */
export const USER_ID = optionalEnv("USER_ID", "jyot");

/** IANA timezone used for day-rollover math (habits, nutrition, goals). */
export const USER_TIMEZONE = optionalEnv("USER_TIMEZONE", "America/New_York");
