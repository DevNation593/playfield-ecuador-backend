import { Controller, Post, Body, Req, Headers, RawBodyRequest, BadRequestException, HttpCode } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { ApiBearerAuth, ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Request } from 'express';
import Stripe from 'stripe';
import { CreateCheckoutDto } from './dto/checkout.dto';

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  private stripe: Stripe;

  constructor(private readonly paymentsService: PaymentsService) {
    this.stripe = new Stripe(process.env.STRIPE_SECRET || '', { apiVersion: '2025-09-30.clover' });
  }

  @ApiBearerAuth()
  @Post('checkout')
  @ApiOperation({ summary: 'Create Stripe checkout session for booking payment' })
  @ApiResponse({ status: 200, description: 'Checkout URL created successfully' })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  @ApiResponse({ status: 400, description: 'Invalid booking state' })
  createCheckout(@Req() req: Request, @Body() body: CreateCheckoutDto) {
    return this.paymentsService.createCheckout(req.tenantId!, body.bookingId);
  }

  @Post('webhooks')
  @HttpCode(200)
  @ApiOperation({ summary: 'Handle Stripe webhook events' })
  @ApiResponse({ status: 200, description: 'Webhook processed successfully' })
  @ApiResponse({ status: 400, description: 'Invalid webhook signature' })
  async handleWebhook(
    @Req() req: RawBodyRequest<Request>, 
    @Headers('stripe-signature') sig: string
  ) {
    if (!sig) {
      throw new BadRequestException('Missing stripe-signature header');
    }

    if (!process.env.STRIPE_WEBHOOK_SECRET) {
      throw new BadRequestException('Stripe webhook secret not configured');
    }

    let event: Stripe.Event;
    
    try {
      // Verify webhook signature
      event = this.stripe.webhooks.constructEvent(
        req.rawBody || Buffer.from(''),
        sig,
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err: any) {
      console.error('⚠️  Webhook signature verification failed:', err.message);
      throw new BadRequestException(`Webhook Error: ${err.message}`);
    }

    console.log('✅ Webhook verified:', event.type);

    // Use event ID as idempotency key to prevent duplicate processing
    const idempotencyKey = event.id;
    
    return this.paymentsService.handleWebhook(event, idempotencyKey);
  }
}
