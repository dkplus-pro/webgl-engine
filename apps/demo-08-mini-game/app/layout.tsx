import "./styles.css";
import type { ReactNode } from "react";

export const metadata = { title: "Lesson 08 · Mini arena" };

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
