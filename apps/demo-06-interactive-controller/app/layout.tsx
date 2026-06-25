import "./styles.css";
import type { ReactNode } from "react";

export const metadata = { title: "Lesson 06 · Loop + input" };

export default function RootLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
