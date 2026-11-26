"use client";

import { useRepliva } from "@repliva/react";

export function HelpButton() {
  const { ready, isOpen, unread, toggle } = useRepliva();
  return (
    <button type="button" onClick={toggle} disabled={!ready}>
      {isOpen ? "Close chat" : "Chat with us"}
      {unread > 0 ? ` (${unread})` : ""}
    </button>
  );
}
