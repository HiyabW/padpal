export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
export type JsonObject = { [key: string]: JsonValue };

export type ApiErrorBody = {
  message?: string;
  error?: {
    message?: string;
    [key: string]: JsonValue | undefined;
  };
  [key: string]: JsonValue | undefined;
};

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
