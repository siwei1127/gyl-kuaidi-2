"use client";

import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import {
  Badge,
  Button,
  Card,
  Col,
  DatePicker,
  Flex,
  Form,
  Input,
  Layout,
  Modal,
  Row,
  Select,
  Space,
  Statistic,
  Tag,
  Typography,
  Upload,
  message,
} from "antd";
import type { UploadProps } from "antd";
import { InboxOutlined, PlusOutlined, UploadOutlined } from "@ant-design/icons";

type Company = { id: string; name: string };

type BatchCard = {
  id: string;
  name: string;
  billMonth: string;
  status: "OPEN" | "ARCHIVED";
  company: { id: string; name: string };
  courierTotalCents: number;
  systemTotalCents: number;
  diffCents: number;
  abnormalCount: number;
  pendingCount: number;
};

function money(cents: number) {
  return (cents / 100).toFixed(2);
}

export default function BatchesClient({ companies }: { companies: Company[] }) {
  const [billMonth, setBillMonth] = useState(dayjs().format("YYYY-MM"));
  const [loading, setLoading] = useState(false);
  const [batches, setBatches] = useState<BatchCard[]>([]);
  const [stats, setStats] = useState<{
    monthDiffCents: number;
    monthAbnormal: number;
    monthPending: number;
  } | null>(null);

  const [importOpen, setImportOpen] = useState(false);
  const [form] = Form.useForm();
  const [file, setFile] = useState<File | null>(null);

  const [archiving, setArchiving] = useState<string | null>(null);

  const companyOptions = useMemo(
    () => companies.map((c) => ({ value: c.id, label: c.name })),
    [companies],
  );

  async function refresh(nextMonth?: string) {
    const month = nextMonth ?? billMonth;
    setLoading(true);
    try {
      const res = await fetch(`/api/batches?billMonth=${month}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "加载失败");
      setBatches(data.batches);
      setStats(data.stats);
    } catch (e) {
      message.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [billMonth]);

  const uploadProps: UploadProps = {
    multiple: false,
    maxCount: 1,
    accept:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,.xlsx,.xls",
    beforeUpload: (f) => {
      setFile(f as unknown as File);
      return false;
    },
    onRemove: () => setFile(null),
  };

  async function doImport() {
    const values = await form.validateFields();
    if (!file) {
      message.warning("请先选择 Excel 文件");
      return;
    }
    const month = values.billMonth.format("YYYY-MM");

    const fd = new FormData();
    fd.set("companyId", values.companyId);
    fd.set("billMonth", month);
    if (values.batchName) fd.set("batchName", values.batchName);
    fd.set("file", file);

    const hide = message.loading("正在导入并校验...", 0);
    try {
      const res = await fetch("/api/batches/import", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "导入失败");
      message.success(
        `导入完成：${data.importedRows} 行（待处理 ${data.pendingRows}）`,
      );
      setImportOpen(false);
      form.resetFields();
      setFile(null);
      setBillMonth(month);
      await refresh(month);
    } catch (e) {
      message.error((e as Error).message);
    } finally {
      hide();
    }
  }

  async function archiveBatch(batchId: string) {
    setArchiving(batchId);
    try {
      const res = await fetch(`/api/batches/${batchId}/archive`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "归档失败");
      message.success("已归档");
      await refresh();
    } catch (e) {
      message.error((e as Error).message);
    } finally {
      setArchiving(null);
    }
  }

  return (
    <Layout style={{ background: "transparent" }}>
      <Flex justify="space-between" align="center" style={{ marginBottom: 12 }}>
        <Space size="middle">
          <Typography.Title level={4} style={{ margin: 0 }}>
            对账批次
          </Typography.Title>
          <DatePicker
            picker="month"
            value={dayjs(billMonth)}
            onChange={(v) => v && setBillMonth(v.format("YYYY-MM"))}
            allowClear={false}
          />
        </Space>
        <Space>
          <Button icon={<PlusOutlined />} disabled>
            新建批次（预留）
          </Button>
          <Button
            type="primary"
            icon={<UploadOutlined />}
            onClick={() => {
              form.setFieldsValue({ billMonth: dayjs(billMonth) });
              setImportOpen(true);
            }}
          >
            导入 Excel
          </Button>
        </Space>
      </Flex>

      <Row gutter={[12, 12]}>
        {batches.map((b) => {
          const diffAbs = Math.abs(b.diffCents);
          const diffColor =
            b.diffCents > 0 ? "#cf1322" : b.diffCents < 0 ? "#d48806" : "#1f2937";
          return (
            <Col key={b.id} xs={24} sm={12} lg={8} xl={6}>
              <Badge.Ribbon
                color={b.status === "ARCHIVED" ? "gray" : "blue"}
                text={b.status === "ARCHIVED" ? "已归档" : "进行中"}
              >
                <Card
                  loading={loading}
                  size="small"
                  hoverable
                  styles={{ body: { padding: 12 } }}
                  title={
                    <Space>
                      <Typography.Text strong>{b.company.name}</Typography.Text>
                      <Tag bordered={false}>{b.billMonth}</Tag>
                    </Space>
                  }
                  extra={
                    <Button
                      size="small"
                      disabled={b.status === "ARCHIVED" || b.pendingCount > 0}
                      loading={archiving === b.id}
                      onClick={() => archiveBatch(b.id)}
                    >
                      归档
                    </Button>
                  }
                >
                  <Typography.Text
                    ellipsis
                    title={b.name}
                    style={{ display: "block" }}
                  >
                    {b.name}
                  </Typography.Text>
                  <Flex justify="space-between" style={{ marginTop: 10 }}>
                    <div>
                      <Typography.Text type="secondary">总差额</Typography.Text>
                      <div style={{ fontSize: 18, fontWeight: 700, color: diffColor }}>
                        ¥{money(b.diffCents)}
                      </div>
                      <Typography.Text type="secondary">
                        快递方 ¥{money(b.courierTotalCents)} · 系统 ¥
                        {money(b.systemTotalCents)}
                      </Typography.Text>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <Typography.Text type="secondary">异常数</Typography.Text>
                      <div style={{ fontSize: 18, fontWeight: 700 }}>
                        {b.abnormalCount}
                      </div>
                      <Typography.Text type="secondary">
                        待处理 {b.pendingCount}
                      </Typography.Text>
                    </div>
                  </Flex>
                  {diffAbs > 0 && b.pendingCount > 0 ? (
                    <div
                      style={{
                        marginTop: 10,
                        padding: "6px 8px",
                        borderRadius: 8,
                        background: "rgba(255, 77, 79, 0.08)",
                        border: "1px solid rgba(255, 77, 79, 0.2)",
                      }}
                    >
                      <Typography.Text strong style={{ color: "#cf1322" }}>
                        存在待处理异常：请优先核对
                      </Typography.Text>
                    </div>
                  ) : null}
                </Card>
              </Badge.Ribbon>
            </Col>
          );
        })}
      </Row>

      <Card
        size="small"
        style={{ marginTop: 12 }}
        styles={{ body: { padding: "10px 12px" } }}
      >
        <Row gutter={16}>
          <Col xs={24} sm={8}>
            <Statistic
              title="当月总差额"
              value={stats ? money(stats.monthDiffCents) : "--"}
              prefix="¥"
              valueStyle={{
                color: stats
                  ? stats.monthDiffCents > 0
                    ? "#cf1322"
                    : stats.monthDiffCents < 0
                      ? "#d48806"
                      : "#111827"
                  : undefined,
              }}
            />
          </Col>
          <Col xs={12} sm={8}>
            <Statistic title="总异常订单数" value={stats?.monthAbnormal ?? 0} />
          </Col>
          <Col xs={12} sm={8}>
            <Statistic title="待处理数" value={stats?.monthPending ?? 0} />
          </Col>
        </Row>
      </Card>

      <Modal
        title="导入快递账单（单 Sheet Excel）"
        open={importOpen}
        onCancel={() => setImportOpen(false)}
        onOk={() => void doImport()}
        okText="开始导入"
        confirmLoading={loading}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item
            label="快递公司"
            name="companyId"
            rules={[{ required: true, message: "请选择快递公司" }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              options={companyOptions}
              placeholder="请选择"
            />
          </Form.Item>
          <Form.Item
            label="账期（月）"
            name="billMonth"
            rules={[{ required: true, message: "请选择账期" }]}
          >
            <DatePicker picker="month" style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item label="批次名称（可选）" name="batchName">
            <Input placeholder="不填则自动生成" />
          </Form.Item>
          <Form.Item label="Excel 文件">
            <Upload.Dragger {...uploadProps}>
              <p className="ant-upload-drag-icon">
                <InboxOutlined />
              </p>
              <p className="ant-upload-text">点击或拖拽上传</p>
              <p className="ant-upload-hint">
                支持单 Sheet；会自动按计费标准计算并标记异常
              </p>
            </Upload.Dragger>
          </Form.Item>
        </Form>
      </Modal>
    </Layout>
  );
}

