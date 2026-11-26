import { signIdentity } from "@repliva/node";
import { type ReplivaUser, ReplivaWidget } from "@repliva/react";
import type { ReactNode } from "react";
import { getCurrentUser } from "../lib/session";

export const metadata = { title: "Repliva + Next.js" };

/** Signs the user on the server, so the identity secret never reaches the browser. */
async function replivaUser(): Promise<ReplivaUser | undefined> {
  const user = await getCurrentUser();
  const secret = process.env.REPLIVA_IDENTITY_SECRET;
  if (!user || !secret) return undefined;
  return { ...user, hash: signIdentity(user.id, secret) };
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const widgetKey = process.env.NEXT_PUBLIC_REPLIVA_WIDGET_KEY ?? "";
  return (
    <html lang="en">
      <body>
        {children}
        <ReplivaWidget
          widgetKey={widgetKey}
          baseUrl={process.env.NEXT_PUBLIC_REPLIVA_BASE_URL}
          user={await replivaUser()}
          attributes={{ plan: "pro" }}
        />
      </body>
    </html>
  );
}
