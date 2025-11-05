import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async getMetrics() {
    const [tenantCount, activeCount, subscriptions] = await Promise.all([
      this.prisma.tenant.count(),
      this.prisma.tenant.count({ where: { status: 'ACTIVE' } }),
      this.prisma.subscription.findMany({ where: { status: 'active' }, include: { tenant: true } }),
    ]);

    // Estimate MRR (placeholder calculation)
    const mrr = subscriptions.length * 99; // assume $99/mo per subscription

    return {
      totalTenants: tenantCount,
      activeTenants: activeCount,
      activeSubscriptions: subscriptions.length,
      estimatedMRR: mrr,
    };
  }
}
