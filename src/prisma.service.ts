import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { RequestContext } from './request-context';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private prismaClient: PrismaClient;
  
  constructor() {
    const baseClient = new PrismaClient();
    
    // Prisma extension to enforce tenant scoping (replaces $use middleware in Prisma 6+)
    this.prismaClient = baseClient.$extends({
      query: {
        $allModels: {
          async $allOperations({ model, operation, args, query }: any) {
            const ctx = RequestContext.get();
            const tenantId = ctx?.tenantId;

            // Only apply to models that have tenantId column
            const modelsWithTenant = ['User', 'Venue', 'Field', 'PricingRule', 'Blackout', 'Booking', 'Payment', 'Subscription', 'Notification'];

            if (tenantId && modelsWithTenant.includes(model || '')) {
              // For read operations, add where filter
              if (operation === 'findUnique' || operation === 'findMany' || operation === 'findFirst') {
                if (!args) args = {};
                if (!args.where) args.where = {};
                args.where = { AND: [args.where, { tenantId }] };
              }

              // For create operations, inject tenantId
              if (operation === 'create') {
                if (!args) args = { data: {} };
                if (!args.data) args.data = {};
                if (!args.data.tenantId) {
                  args.data.tenantId = tenantId;
                }
              }

              // For update/delete operations, add where filter
              if (operation === 'update' || operation === 'delete' || operation === 'updateMany' || operation === 'deleteMany') {
                if (!args) args = {};
                if (!args.where) args.where = {};
                args.where = { AND: [args.where, { tenantId }] };
              }
            }

            return query(args);
          },
        },
      },
    }) as any;
  }

  get $transaction() {
    return this.prismaClient.$transaction.bind(this.prismaClient);
  }

  get tenant() {
    return this.prismaClient.tenant;
  }

  get user() {
    return this.prismaClient.user;
  }

  get customer() {
    return this.prismaClient.customer;
  }

  get venue() {
    return this.prismaClient.venue;
  }

  get field() {
    return this.prismaClient.field;
  }

  get pricingRule() {
    return this.prismaClient.pricingRule;
  }

  get blackout() {
    return this.prismaClient.blackout;
  }

  get booking() {
    return this.prismaClient.booking;
  }

  get payment() {
    return this.prismaClient.payment;
  }

  get subscription() {
    return this.prismaClient.subscription;
  }

  get planLimit() {
    return this.prismaClient.planLimit;
  }

  get notification() {
    return this.prismaClient.notification;
  }

  async onModuleInit() {
    await (this.prismaClient as any).$connect();
  }

  async onModuleDestroy() {
    await (this.prismaClient as any).$disconnect();
  }
}
