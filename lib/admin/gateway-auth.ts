/**
 * Admin access through the private gateway.
 *
 * The gateway admits only the owner's own devices, then forwards to this
 * deployment with a shared secret in a header. The secret is the whole proof:
 * the public site is reachable by anyone, so no other gateway-supplied header
 * (host, address, user) may be trusted. Without a valid secret the Google
 * sign-in rules apply unchanged.
 *
 * Runtime-neutral on purpose: middleware runs on the edge and the API routes on
 * Node, and both must reach the same decision.
 */
export const ADMIN_GATEWAY_ORIGIN = "https://dotcom.jackpark.me";

export const ADMIN_GATEWAY_SECRET_HEADER = "x-admin-gateway-secret";

/**
 * A shorter setting turns gateway access off. It also covers the empty case:
 * the gateway sends an empty header when its own variable is unset, and that
 * must never match an empty setting here.
 */
const MIN_SECRET_LENGTH = 32;

type AdminGatewayEnv = {
  ADMIN_GATEWAY_SECRET?: string;
  ADMIN_GATEWAY_SECRET_PREVIOUS?: string;
  ADMIN_GOOGLE_EMAIL?: string;
};

/** Named one by one: edge bundles only resolve direct `process.env.X` reads. */
function readGatewayEnv(): AdminGatewayEnv {
  return {
    ADMIN_GATEWAY_SECRET: process.env.ADMIN_GATEWAY_SECRET,
    ADMIN_GATEWAY_SECRET_PREVIOUS: process.env.ADMIN_GATEWAY_SECRET_PREVIOUS,
    ADMIN_GOOGLE_EMAIL: process.env.ADMIN_GOOGLE_EMAIL,
  };
}

/** Constant-time for equal lengths; `node:crypto` is not available on the edge. */
function secretsMatch(provided: string, expected: string): boolean {
  if (provided.length !== expected.length) {
    return false;
  }
  let difference = 0;
  for (let index = 0; index < expected.length; index += 1) {
    difference |=
      (provided.codePointAt(index) ?? 0) ^ (expected.codePointAt(index) ?? 0);
  }
  return difference === 0;
}

/** The administrator's email when the secret is valid, otherwise null. */
export function resolveAdminGatewayActor(
  providedSecret: string | null | undefined,
  env: AdminGatewayEnv = readGatewayEnv(),
): string | null {
  const actorEmail = env.ADMIN_GOOGLE_EMAIL?.trim();
  if (!providedSecret || !actorEmail) {
    return null;
  }

  const accepted = [
    env.ADMIN_GATEWAY_SECRET,
    env.ADMIN_GATEWAY_SECRET_PREVIOUS,
  ].some(
    (expected) =>
      expected !== undefined &&
      expected.length >= MIN_SECRET_LENGTH &&
      secretsMatch(providedSecret, expected),
  );
  return accepted ? actorEmail : null;
}
