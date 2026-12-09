import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Chat to SQL — Ask your data", description: "Turn natural language into SQL and explore your data." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
