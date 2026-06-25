import "./styles.css";
import type { ReactNode } from "react";

export const metadata = { title: "Lesson 04 · ECS render bridge" };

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
