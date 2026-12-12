/**
 * @fileoverview Shared types for API requests, responses and the realtime client.
 */

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
export type JsonObject = { [key: string]: JsonValue };

export type ApiErrorBody = {
  message?: string;
  error?: JsonObject & { message?: string };
} & Record<string, JsonValue | undefined>;

export type ApiFetchOptions = RequestInit & {
  headers?: HeadersInit;
};

export type ChatSocketHandlers = {
  onNewMessage?: ((payload: unknown) => void) | null;
  onMatchCreated?: ((payload: unknown) => void) | null;
};

export type PresignUploadResponse = {
  uploadUrl?: string;
  imageUrl?: string;
};

export type ImageUploadResponse = {
  imageUrl?: string;
  key?: string;
};
