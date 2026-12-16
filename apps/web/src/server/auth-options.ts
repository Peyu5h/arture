import { passkey } from "@better-auth/passkey";
import { type BetterAuthOptions, betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { anonymous, magicLink, organization } from "better-auth/plugins";

type Env = Record<string, string | undefined>;

export function buildAuth(
  db: Parameters<typeof drizzleAdapter>[0],
  schema: Record<string, unknown>,
  env: Env = process.env,
) {
  const secret = env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET is not set");
  const baseURL = env.BETTER_AUTH_URL ?? env.APP_URL ?? vercelUrl(env);
  const socialProviders: BetterAuthOptions["socialProviders"] = {};
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET)
    socialProviders.google = {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    };
  if (env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET)
    socialProviders.github = {
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
    };

  return betterAuth({
    appName: "Arture",
    secret,
    baseURL,
    trustedOrigins: trusted(env, baseURL),
    database: drizzleAdapter(db, { provider: "pg", schema }),
    socialProviders,
    advanced: { useSecureCookies: baseURL?.startsWith("https://") },
    // guests are minted on demand, often many behind one nat
    rateLimit: { customRules: { "/sign-in/anonymous": { window: 60, max: 30 } } },
    plugins: [
      anonymous(),
      magicLink({
        // no email provider until phase 10: the link goes to the server log
        sendMagicLink: async ({ email, url }) => {
          console.info(`[auth] magic link for ${email}: ${url}`);
        },
      }),
      organization(),
      passkey({ rpName: "Arture" }),
    ],
  });
}

function vercelUrl(env: Env) {
  return env.VERCEL_URL ? `https://${env.VERCEL_URL}` : undefined;
}

// the canonical url, this deployment, its branch alias, the production domain and any extra
// domains (AUTH_TRUSTED_ORIGINS, comma separated) may all call the auth api
export function trusted(env: Env, baseURL?: string) {
  const host = (h?: string) => (h ? `https://${h}` : undefined);
  const extra = env.AUTH_TRUSTED_ORIGINS?.split(",").map((o) => o.trim()) ?? [];
  const all = [
    baseURL,
    host(env.VERCEL_URL),
    host(env.VERCEL_BRANCH_URL),
    host(env.VERCEL_PROJECT_PRODUCTION_URL),
    ...extra,
  ];
  return [...new Set(all.filter((o): o is string => !!o))];
}

export type Auth = ReturnType<typeof buildAuth>;
