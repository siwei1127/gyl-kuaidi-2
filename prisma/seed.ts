import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const companyNames = ["顺丰", "中通", "圆通", "申通", "韵达", "京东物流"];

  for (const name of companyNames) {
    const company = await prisma.courierCompany.upsert({
      where: { name },
      create: { name },
      update: {},
    });

    const enabledRule = await prisma.billingRule.findFirst({
      where: { companyId: company.id, enabled: true },
    });

    if (!enabledRule) {
      await prisma.billingRule.create({
        data: {
          companyId: company.id,
          enabled: true,
          firstWeightKg: 1,
          firstPriceCents: 1200,
          stepWeightKg: 1,
          stepPriceCents: 500,
          bagFeeCents: 0,
          boxFeeCents: 0,
          toleranceCents: 100, // ¥1.00
        },
      });
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });

