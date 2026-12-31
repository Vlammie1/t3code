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

/** Audio goes from the client straight to Deepgram's EU host and is not used for training. */
const listenUrl = (language: string) =>
  `wss://api.eu.deepgram.com/v1/listen?${new URLSearchParams({
    model: "nova-3",
    language,
    interim_results: "true",
    smart_format: "true",
    punctuate: "true",
    endpointing: "300",
    mip_opt_out: "true",
  }).toString()}`;

/** A token of 30 seconds, enough to open the socket; the API key never leaves the server. */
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
  const request = (url: string) =>
    http
      .execute(
        HttpClientRequest.post(url).pipe(
          HttpClientRequest.setHeader("Authorization", `Token ${key}`),
          HttpClientRequest.bodyJsonUnsafe({ ttl_seconds: 30 }),
        ),
      )
      .pipe(
        Effect.flatMap(HttpClientResponse.filterStatusOk),
        Effect.flatMap(HttpClientResponse.schemaBodyJson(GrantResponse)),
      );
  const grant = yield* request(GRANT_URLS[0]!).pipe(
    Effect.catch(() => request(GRANT_URLS[1]!)),
    Effect.mapError((cause) => new LiveSpeechError({ reason: "rejected", cause })),
  );
  return {
    token: grant.access_token,
    url: listenUrl(language),
  } satisfies LiveSpeechGrant;
});
