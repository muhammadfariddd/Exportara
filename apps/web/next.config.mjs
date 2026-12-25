import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

// Load root monorepo .env into process.env without overriding existing env vars
const rootEnvPath = resolve(process.cwd(), "../../.env");
if (existsSync(rootEnvPath)) {
  for (const rawLine of readFileSync(rootEnvPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

const dev = process.env.NODE_ENV !== "production";
// Next injects inline bootstrap scripts, so 'unsafe-inline' is required without
// a nonce middleware. 'unsafe-eval' is only needed by the dev toolchain.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export default {
  devIndicators: false,
  serverExternalPackages: ["pg"],
  transpilePackages: ["@exportara/matching"],
  outputFileTracingRoot: resolve(import.meta.dirname, "../.."),
  outputFileTracingIncludes: {
    "/api/**": ["../../data/seed/buyers/profiles.csv"],
    "/dashboard/**": ["../../data/seed/buyers/profiles.csv"],
    "/buyer/**": ["../../data/seed/buyers/profiles.csv"],
  },
  async headers() {
    // HSTS is intentionally omitted: these headers are served over whatever
    // protocol the deployment uses, and HSTS must only be sent over HTTPS.
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          { key: "Content-Security-Policy", value: csp },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};
