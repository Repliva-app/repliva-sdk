import { HelpButton } from "./help-button";

export default function Home() {
  return (
    <main style={{ fontFamily: "system-ui", padding: 32 }}>
      <h1>Repliva in the Next.js App Router</h1>
      <p>
        The widget is added once in <code>app/layout.tsx</code>. This button
        controls it with <code>useRepliva()</code>.
      </p>
      <HelpButton />
    </main>
  );
}
