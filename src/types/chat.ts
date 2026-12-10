export type ChatMessage = {
  _id?: string;
  from?: string | number;
  to?: string | number;
  text?: string;
  date?: string | Date;
  [key: string]: unknown;
};

export type ChatThread = {
  id: string | number;
  name?: string;
  pfp?: string;
  sortedMessages?: ChatMessage[] | Record<string, ChatMessage>;
  hasMore?: boolean;
  [key: string]: unknown;
};

export type ChatsResponse = {
  messages?: Record<string, ChatThread>;
  [key: string]: unknown;
};