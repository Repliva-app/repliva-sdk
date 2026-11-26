import { ReplivaWidget, useRepliva } from "@repliva/react";
import { useEffect, useState } from "react";

function ChatControls() {
  const { ready, isOpen, unread, open, close, on } = useRepliva();
  const [last, setLast] = useState<string>();

  // Any widget event can be followed with on(); it returns its own cleanup.
  useEffect(() => on("message", (message) => setLast(message.text)), [on]);

  return (
    <section>
      <p>
        {ready ? "Widget ready" : "Loading the widget…"} · {unread} unread
      </p>
      <button type="button" onClick={isOpen ? close : open} disabled={!ready}>
        {isOpen ? "Close chat" : "Open chat"}
      </button>
      {last && <p>Last reply: {last}</p>}
    </section>
  );
}

export function App() {
  const [lang, setLang] = useState("en");
  return (
    <main style={{ fontFamily: "system-ui", padding: 32 }}>
      <h1>Repliva + Vite + React</h1>
      <label>
        Language{" "}
        <select value={lang} onChange={(e) => setLang(e.target.value)}>
          <option value="en">English</option>
          <option value="fr">Français</option>
          <option value="ar">العربية</option>
        </select>
      </label>
      <ChatControls />
      <ReplivaWidget
        widgetKey={import.meta.env.VITE_REPLIVA_WIDGET_KEY ?? ""}
        lang={lang}
      />
    </main>
  );
}
