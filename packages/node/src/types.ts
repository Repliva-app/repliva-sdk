/** Who wrote a message. */
export type MessageAuthor = "contact" | "ai" | "human" | "system";
export type MessageStatus = "queued" | "sent" | "delivered" | "read" | "failed";
export type ConversationStatus = "open" | "waiting" | "resolved";
/** Who is answering the conversation. */
export type ConversationHandler = "ai" | "human" | "unassigned";
export type MediaKind = "image" | "audio" | "video" | "document";

export interface ContactFact {
  label: string;
  value: string;
}

export interface Contact {
  id: string;
  name: string;
  phone: string | null;
  language: string | null;
  tags: string[];
  facts: ContactFact[];
  optedOut: boolean;
  /** ISO 8601. */
  lastSeenAt: string;
}

export interface Conversation {
  id: string;
  status: ConversationStatus;
  handler: ConversationHandler;
  needsAttention: boolean;
  intent: string | null;
  /** ISO 8601. */
  lastMessageAt: string;
  lastMessagePreview: string;
  contactId: string;
  contactName: string;
  contactPhone: string | null;
}

/** A message in a conversation. Internal notes and system events are left out. */
export interface Message {
  id: string;
  author: Exclude<MessageAuthor, "system">;
  authorName: string | null;
  text: string;
  /** Delivery status of outgoing messages; null for incoming ones. */
  status: MessageStatus | null;
  /** ISO 8601. */
  createdAt: string;
}

export interface PageParams {
  /** 1 to 100; 25 by default. */
  limit?: number;
  /** The `nextCursor` of the previous page. */
  cursor?: string;
}

interface Paged {
  /** Pass as `cursor` for the next page; null on the last page. */
  nextCursor: string | null;
}

export interface ContactList extends Paged {
  contacts: Contact[];
}

export interface ConversationList extends Paged {
  conversations: Conversation[];
}

export interface MessageList extends Paged {
  messages: Message[];
}

export interface SendMessageParams {
  conversationId: string;
  /** 1 to 4,000 characters. */
  text: string;
}

export interface SendMessageResult {
  message: { id: string; status: "queued" };
}

// Webhooks

export interface WebhookContact {
  id: string;
  name: string;
  phone: string | null;
}

export interface MessageReceivedData {
  conversationId: string;
  messageId: string;
  contact: WebhookContact;
  text: string;
  media: { kind: MediaKind; mime: string } | null;
}

export interface MessageSentData {
  conversationId: string;
  messageId: string;
  author: MessageAuthor;
  authorName: string | null;
  contact: WebhookContact;
  text: string;
}

export interface ConversationHandoffData {
  conversationId: string;
  /** Why the conversation was handed to the team. */
  reason: string;
}

export interface AppointmentBookedData {
  conversationId: string;
  contact: WebhookContact;
  /** ISO 8601. */
  startsAt: string;
}

export interface WebhookDataMap {
  "message.received": MessageReceivedData;
  "message.sent": MessageSentData;
  "conversation.handoff": ConversationHandoffData;
  "appointment.booked": AppointmentBookedData;
}

export type WebhookEventType = keyof WebhookDataMap;

/** A verified webhook delivery. Narrow on `event` to get the typed `data`. */
export type WebhookEvent = {
  [E in WebhookEventType]: {
    event: E;
    /** ISO 8601. */
    createdAt: string;
    data: WebhookDataMap[E];
  };
}[WebhookEventType];
