import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FieldFuel — stay healthy without a routine",
  description:
    "A real-life health copilot for people who travel constantly, work odd hours, and eat wherever they are.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-sans antialiased min-h-screen">{children}</body>
    </html>
  );
}
