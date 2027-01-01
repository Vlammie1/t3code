import { LiveSpeechError, type LiveSpeechGrant } from "@t3tools/contracts/speech";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";

import * as ServerSettings from "../serverSettings.ts";

// The token comes from the EU host first; an account without EU access still gets one globally.
const GRANT_URLS = [
  "https://api.eu.deepgram.com/v1/auth/grant",
  "https://api.deepgram.com/v1/auth/grant",
];
const GrantResponse = Schema.Struct({ access_token: Schema.String });

type GrantOutcome =
  | { readonly kind: "jwt"; readonly token: string }
  | { readonly kind: "forbidden" }
  | { readonly kind: "failed" };

/** Audio goes from the client straight to Deepgram's EU host first and is not used for training. */
const listenUrl = (
  language: string,
  host: "api.eu.deepgram.com" | "api.deepgram.com" = "api.eu.deepgram.com",
) =>
  `wss://${host}/v1/listen?${new URLSearchParams({
    model: "nova-3",
    language,
    interim_results: "true",
    smart_format: "true",
    punctuate: "true",
    endpointing: "300",
    mip_opt_out: "true",
  }).toString()}`;

/** A token of 30 seconds, enough to open the socket; keys without grant scope connect directly. */
export const grantLiveSpeech = Effect.fn("LiveSpeech.grant")(function* (language: string) {
  const settings = yield* ServerSettings.ServerSettingsService;
  const key = yield* settings.getSettings.pipe(
    Effect.map((value) => value.cloudSpeechCredentials.deepgram),
    Effect.mapError((cause) => new LiveSpeechError({ reason: "unavailable", cause })),
  );
  if (typeof key !== "string" || key === "") {
    return yield* new LiveSpeechError({ reason: "not-configured" });
  }
  const http = yield* HttpClient.HttpClient;
  const requestGrant = Effect.fn("LiveSpeech.requestGrant")(
    function* (url: string) {
      const response = yield* http.execute(
        HttpClientRequest.post(url).pipe(
          HttpClientRequest.setHeader("Authorization", `Token ${key}`),
          HttpClientRequest.bodyJsonUnsafe({ ttl_seconds: 30 }),
        ),
      );
      if (response.status >= 200 && response.status < 300) {
        const data = yield* HttpClientResponse.schemaBodyJson(GrantResponse)(response);
        return { kind: "jwt", token: data.access_token } satisfies GrantOutcome;
      }
      // 403 means the key is valid for streaming, just lacks Member/Admin auth:grant scope.
      if (response.status === 403) {
        return { kind: "forbidden" } satisfies GrantOutcome;
      }
      return { kind: "failed" } satisfies GrantOutcome;
    },
    Effect.orElseSucceed((): GrantOutcome => ({ kind: "failed" })),
  );

  const eu = yield* requestGrant(GRANT_URLS[0]!);
  if (eu.kind === "jwt") {
    return {
      token: eu.token,
      url: listenUrl(language, "api.eu.deepgram.com"),
    } satisfies LiveSpeechGrant;
  }
  const global = yield* requestGrant(GRANT_URLS[1]!);
  if (global.kind === "jwt") {
    return {
      token: global.token,
      url: listenUrl(language, "api.deepgram.com"),
    } satisfies LiveSpeechGrant;
  }
  if (eu.kind === "forbidden" || global.kind === "forbidden") {
    return {
      token: key,
      url: listenUrl(
        language,
        eu.kind === "forbidden" ? "api.eu.deepgram.com" : "api.deepgram.com",
      ),
    } satisfies LiveSpeechGrant;
  }
  return yield* new LiveSpeechError({ reason: "rejected" });
});
