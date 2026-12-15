import type { Metadata } from "next";
import { BriefReadyProvider } from "@/context/BriefReadyContext";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "BriefReady — Turn Client Requests Into Clear, Evidence-Backed Briefs",
  description:
    "Paste one client message and separate Confirmed requirements, Unclear wording, and Missing decisions — without guessing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F8F0E3] text-[#292A27] antialiased">
        <BriefReadyProvider>{children}</BriefReadyProvider>
      </body>
    </html>
  );
}
