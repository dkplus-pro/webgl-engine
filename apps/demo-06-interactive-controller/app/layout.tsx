import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./styles.css";

export const metadata: Metadata = {
  title: "Lesson 06 — Interactive Controller",
  description:
    "Phase 6 deterministic input state and interactive controller demo for the JS 3D WebGL ECS engine course.",
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
