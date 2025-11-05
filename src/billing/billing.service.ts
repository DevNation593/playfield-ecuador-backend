import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import Stripe from 'stripe';

@Injectable()
export class BillingService {
  private stripe: Stripe;

  constructor(private readonly prisma: PrismaService) {
    this.stripe = new Stripe(process.env.STRIPE_SECRET || '', { apiVersion: '2025-09-30.clover' });
  }

  async subscribe(tenantId: string, planCode: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new Error('Tenant not found');

    let customerId = (await this.prisma.subscription.findFirst({ where: { tenantId } }))?.stripeCustomerId;

    if (!customerId) {
      const customer = await this.stripe.customers.create({
        metadata: { tenantId },
      });
      customerId = customer.id;
    }

    // Create subscription
    const subscription = await this.stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: `price_${planCode}` }],
      metadata: { tenantId, planCode },
    });

    // Find existing subscription for tenant
    const existing = await this.prisma.subscription.findFirst({
      where: { tenantId },
    });

    if (existing) {
      await this.prisma.subscription.update({
        where: { id: existing.id },
        data: {
          stripeSubscriptionId: subscription.id,
          planCode,
          status: subscription.status,
          currentPeriodEnd: new Date((subscription as any).current_period_end * 1000),
        },
      });
    } else {
      await this.prisma.subscription.create({
        data: {
          tenantId,
          stripeCustomerId: customerId,
          stripeSubscriptionId: subscription.id,
          planCode,
          status: subscription.status,
          currentPeriodEnd: new Date((subscription as any).current_period_end * 1000),
        },
      });
    }

    return { subscriptionId: subscription.id };
  }

  async handleWebhook(event: Stripe.Event) {
    if (event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') {
      const subscription = event.data.object as Stripe.Subscription;
      const tenantId = subscription.metadata.tenantId;

      if (!tenantId) return { processed: false };

      const status = subscription.status === 'active' ? 'ACTIVE' : 'SUSPENDED';

      await this.prisma.$transaction([
        this.prisma.subscription.updateMany({
          where: { stripeSubscriptionId: subscription.id },
          data: { status: subscription.status },
        }),
        this.prisma.tenant.updateMany({
          where: { id: tenantId },
          data: { status },
        }),
      ]);

      return { processed: true };
    }

    return { processed: false };
  }
}
