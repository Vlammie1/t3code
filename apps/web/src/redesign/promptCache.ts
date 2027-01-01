import type { OrchestrationV2ProviderTurn } from "@t3tools/contracts/orchestrationV2";

export interface PromptCacheWindow {
  readonly ttlMs: number;
  readonly expiresAt: number;
}

/**
 * How long the provider keeps this chat's prompt cached. Every request renews it, a cache read
 * included, but only requests that wrote to the cache report a lifetime.
 */
export function promptCacheWindow(
  turns: ReadonlyArray<Pick<OrchestrationV2ProviderTurn, "tokenUsage">>,
): PromptCacheWindow | null {
  let latestAt = Number.NEGATIVE_INFINITY;
  let latestExpiry: string | undefined;
  let lifetime: { readonly ttlMs: number; readonly at: number } | null = null;
  for (const { tokenUsage } of turns) {
    if (tokenUsage === undefined) continue;
    const at = Date.parse(tokenUsage.updatedAt);
    if (at >= latestAt) {
      latestAt = at;
      latestExpiry = tokenUsage.promptCacheExpiresAt;
    }
    if (tokenUsage.promptCacheTtlMs !== undefined && (lifetime === null || at >= lifetime.at)) {
      lifetime = { ttlMs: tokenUsage.promptCacheTtlMs, at };
    }
  }
  if (lifetime === null) return null;
  return {
    ttlMs: lifetime.ttlMs,
    expiresAt: latestExpiry === undefined ? latestAt + lifetime.ttlMs : Date.parse(latestExpiry),
  };
}
