import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./styles.css";

export const metadata: Metadata = {
  title: "Lesson 07 — Debug Scene",
  description:
    "Phase 7 debug stats, overlay toggles, and scene snapshot demo for the JS 3D WebGL ECS engine course.",
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
