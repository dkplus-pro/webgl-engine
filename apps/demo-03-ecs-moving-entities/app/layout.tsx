import "./styles.css";
import type { ReactNode } from "react";

export const metadata = { title: "Lesson 03 · ECS moving entities" };

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
