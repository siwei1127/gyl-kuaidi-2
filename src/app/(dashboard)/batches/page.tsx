import { prisma } from "@/server/prisma";
import BatchesClient from "./ui";

export const runtime = "nodejs";

export default async function BatchesPage() {
  const companies = await prisma.courierCompany.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  return <BatchesClient companies={companies} />;
}

