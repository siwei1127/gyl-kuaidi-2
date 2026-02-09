import { NextResponse } from "next/server";
import { prisma } from "@/server/prisma";

export async function POST(
  _request: Request,
  context: { params: { batchId: string } },
) {
  const { batchId } = context.params;

  const batch = await prisma.reconcileBatch.findUnique({
    where: { id: batchId },
    select: { id: true, status: true },
  });

  if (!batch) return NextResponse.json({ error: "批次不存在" }, { status: 404 });
  if (batch.status === "ARCHIVED") {
    return NextResponse.json({ ok: true });
  }

  const pending = await prisma.reconcileOrder.count({
    where: { batchId, status: "PENDING" },
  });
  if (pending > 0) {
    return NextResponse.json(
      { error: "仍有待处理异常，无法归档" },
      { status: 400 },
    );
  }

  await prisma.reconcileBatch.update({
    where: { id: batchId },
    data: { status: "ARCHIVED", archivedAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}

