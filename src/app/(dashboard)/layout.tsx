"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layout, Menu } from "antd";
import {
  AppstoreOutlined,
  ExclamationCircleOutlined,
  SettingOutlined,
} from "@ant-design/icons";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const selectedKey =
    pathname.startsWith("/workbench")
      ? "workbench"
      : pathname.startsWith("/pricing")
        ? "pricing"
        : "batches";

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Layout.Sider width={220} theme="light">
        <div
          style={{
            height: 56,
            display: "flex",
            alignItems: "center",
            padding: "0 16px",
            fontWeight: 700,
            letterSpacing: 0.5,
          }}
        >
          快递对账
        </div>
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={[
            {
              key: "batches",
              icon: <AppstoreOutlined />,
              label: <Link href="/batches">对账批次</Link>,
            },
            {
              key: "workbench",
              icon: <ExclamationCircleOutlined />,
              label: <Link href="/workbench">异常工作台</Link>,
            },
            {
              key: "pricing",
              icon: <SettingOutlined />,
              label: <Link href="/pricing">计费标准</Link>,
            },
          ]}
        />
      </Layout.Sider>
      <Layout>
        <Layout.Content style={{ padding: 16 }}>{children}</Layout.Content>
      </Layout>
    </Layout>
  );
}

