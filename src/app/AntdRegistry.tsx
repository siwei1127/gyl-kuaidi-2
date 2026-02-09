"use client";

import { AntdRegistry as Registry } from "@ant-design/nextjs-registry";
import type { ReactNode } from "react";

export default function AntdRegistry({
  children,
}: {
  children: ReactNode;
}) {
  return <Registry>{children}</Registry>;
}

