import Keyv from "@keyvhq/core";

import { isRedisEnabled, redisNamespace, redisUrl } from "./config";

let db: Keyv;
if (isRedisEnabled) {
  // Loaded only when enabled: the client pulls in ioredis, which every server
  // cold start would otherwise evaluate for an adapter it never constructs.
  const { default: KeyvRedis } = await import("@keyvhq/redis");
  const keyvRedis = new KeyvRedis(redisUrl!);
  db = new Keyv({ store: keyvRedis, namespace: redisNamespace || undefined });
} else {
  db = new Keyv();
}

export { db };
