import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/prisma";

const QuerySchema = z.object({
  billMonth: z.string().regex(/^\d{4}-\d{2}$/),
});

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = QuerySchema.safeParse({
    billMonth: url.searchParams.get("billMonth") ?? "",
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "billMonth 需要是 YYYY-MM" }, { status: 400 });
  }

  const batches = await prisma.reconcileBatch.findMany({
    where: { billMonth: parsed.data.billMonth },
    orderBy: [{ createdAt: "desc" }],
    include: { company: { select: { id: true, name: true } } },
  });

  const batchIds = batches.map((b) => b.id);
  if (batchIds.length === 0) {
    return NextResponse.json({
      batches: [],
      stats: { monthDiffCents: 0, monthAbnormal: 0, monthPending: 0 },
    });
  }
  const grouped = await prisma.reconcileOrder.groupBy({
    by: ["batchId", "status"],
    where: { batchId: { in: batchIds } },
    _count: { _all: true },
  });

  const sums = await prisma.reconcileOrder.groupBy({
    by: ["batchId"],
    where: { batchId: { in: batchIds } },
    _sum: {
      billedTotalCents: true,
      systemTotalCents: true,
      diffCents: true,
    },
  });

  const abnormalCount = await prisma.reconcileOrder.groupBy({
    by: ["batchId"],
    where: {
      batchId: { in: batchIds },
      abnormalType: { not: null },
    },
    _count: { _all: true },
  });

  const mapSums = new Map(
    sums.map((s) => [
      s.batchId,
      {
        courierTotalCents: s._sum.billedTotalCents ?? 0,
        systemTotalCents: s._sum.systemTotalCents ?? 0,
        diffCents: s._sum.diffCents ?? 0,
      },
    ]),
  );

  const pendingMap = new Map<string, number>();
  for (const g of grouped) {
    if (g.status === "PENDING") pendingMap.set(g.batchId, g._count._all);
  }

  const abnormalMap = new Map(
    abnormalCount.map((a) => [a.batchId, a._count._all]),
  );

  const enriched = batches.map((b) => {
    const s = mapSums.get(b.id) ?? {
      courierTotalCents: 0,
      systemTotalCents: 0,
      diffCents: 0,
    };

    const pendingCount = pendingMap.get(b.id) ?? 0;
    const abnormal = abnormalMap.get(b.id) ?? 0;

    return {
      id: b.id,
      name: b.name,
      billMonth: b.billMonth,
      status: b.status,
      company: b.company,
      ...s,
      abnormalCount: abnormal,
      pendingCount,
    };
  });

  const stats = enriched.reduce(
    (acc, b) => {
      acc.monthDiffCents += b.diffCents;
      acc.monthPending += b.pendingCount;
      acc.monthAbnormal += b.abnormalCount;
      return acc;
    },
    { monthDiffCents: 0, monthAbnormal: 0, monthPending: 0 },
  );

  return NextResponse.json({ batches: enriched, stats });
}

