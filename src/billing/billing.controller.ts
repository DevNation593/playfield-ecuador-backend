import { Controller, Post, Body, Req, Headers, RawBodyRequest } from '@nestjs/common';
import { BillingService } from './billing.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import Stripe from 'stripe';

@ApiTags('billing')
@Controller('billing')
export class BillingController {
  private stripe: Stripe;

  constructor(private readonly billingService: BillingService) {
    this.stripe = new Stripe(process.env.STRIPE_SECRET || '', { apiVersion: '2025-09-30.clover' });
  }

  @ApiBearerAuth()
  @Post('subscribe')
  subscribe(@Req() req: Request, @Body() body: { planCode: string }) {
    return this.billingService.subscribe(req.tenantId!, body.planCode);
  }

  @Post('webhooks')
  async handleWebhook(@Req() req: RawBodyRequest<Request>, @Headers('stripe-signature') sig: string) {
    const event = this.stripe.webhooks.constructEvent(
      req.rawBody || Buffer.from(''),
      sig,
      process.env.STRIPE_WEBHOOK_SECRET || ''
    );
    return this.billingService.handleWebhook(event);
  }
}
