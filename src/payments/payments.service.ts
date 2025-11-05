import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import { NotificationType } from '@prisma/client';
import Stripe from 'stripe';

@Injectable()
export class PaymentsService {
  private stripe: Stripe;

  constructor(
    private prisma: PrismaService,
    private notificationsGateway: NotificationsGateway,
  ) {
    this.stripe = new Stripe(process.env.STRIPE_SECRET || '', { apiVersion: '2025-09-30.clover' });
  }

  async createCheckout(tenantId: string, bookingId: string) {
    // Validate tenant exists
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) {
      throw new NotFoundException(`Tenant with ID ${tenantId} not found`);
    }

    // Validate booking exists and belongs to tenant
    const booking = await this.prisma.booking.findFirst({
      where: { id: bookingId, tenantId },
      include: { field: true, customer: true },
    });
    
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${bookingId} not found or does not belong to this tenant`);
    }

    // Validate booking is in correct state
    if (booking.status === 'CONFIRMED') {
      throw new BadRequestException('Booking is already confirmed and paid');
    }

    if (booking.status === 'CANCELLED') {
      throw new BadRequestException('Cannot pay for a cancelled booking');
    }

    // Check if booking hold has expired
    if (booking.holdExpiresAt && new Date() > booking.holdExpiresAt) {
      throw new BadRequestException('Booking hold has expired. Please create a new booking');
    }

    const session = await this.stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: { name: `Booking ${bookingId}` },
            unit_amount: booking.totalAmount || 0,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${process.env.WEBAPP_ORIGIN}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.WEBAPP_ORIGIN}/cancel`,
      metadata: { tenantId, bookingId },
    });

    return { url: session.url };
  }

  async handleWebhook(event: Stripe.Event, idempotencyKey: string) {
    console.log(`🔔 Processing webhook: ${event.type}`);

    // Check idempotency - prevent duplicate processing
    const existing = await this.prisma.payment.findFirst({ 
      where: { externalRef: idempotencyKey } 
    });
    
    if (existing) {
      console.log(`⚠️  Webhook already processed: ${idempotencyKey}`);
      return { processed: true, duplicate: true };
    }

    try {
      switch (event.type) {
        case 'checkout.session.completed':
          await this.handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session, idempotencyKey);
          break;

        case 'checkout.session.expired':
          await this.handleCheckoutExpired(event.data.object as Stripe.Checkout.Session);
          break;

        case 'payment_intent.succeeded':
          console.log('✅ Payment intent succeeded:', event.data.object.id);
          break;

        case 'payment_intent.payment_failed':
          await this.handlePaymentFailed(event.data.object as Stripe.PaymentIntent);
          break;

        case 'charge.refunded':
          await this.handleChargeRefunded(event.data.object as Stripe.Charge, idempotencyKey);
          break;

        default:
          console.log(`ℹ️  Unhandled webhook type: ${event.type}`);
      }

      return { processed: true, type: event.type };
    } catch (error: any) {
      console.error(`❌ Error processing webhook ${event.type}:`, error);
      throw error;
    }
  }

  private async handleCheckoutCompleted(session: Stripe.Checkout.Session, idempotencyKey: string) {
    const { tenantId, bookingId } = session.metadata || {};

    if (!tenantId || !bookingId) {
      throw new BadRequestException('Missing metadata in checkout session');
    }

    console.log(`💳 Processing payment for booking: ${bookingId}`);

    // Validate booking exists before processing payment
    const booking = await this.prisma.booking.findFirst({
      where: { id: bookingId, tenantId },
      include: {
        field: { include: { venue: true } },
        customer: true,
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking with ID ${bookingId} not found`);
    }

    if (booking.status === 'CONFIRMED') {
      console.log(`⚠️  Booking ${bookingId} already confirmed`);
      return;
    }

    // Process payment and confirm booking in transaction
    await this.prisma.$transaction([
      this.prisma.booking.update({
        where: { id: bookingId },
        data: { 
          status: 'CONFIRMED',
          totalAmount: session.amount_total || booking.totalAmount,
        },
      }),
      this.prisma.payment.create({
        data: {
          tenantId,
          bookingId,
          provider: 'stripe',
          status: 'completed',
          amount: session.amount_total || 0,
          externalRef: idempotencyKey,
        },
      }),
    ]);

    console.log(`✅ Booking ${bookingId} confirmed and payment recorded`);

    // Emitir notificación de pago confirmado al tenant
    await this.notificationsGateway.createAndEmit({
      type: NotificationType.PAYMENT_CONFIRMED,
      title: '💰 Pago confirmado',
      message: `Pago recibido de ${booking.customer.name} por ${booking.field.name} en ${booking.field.venue.name}. Monto: $${((session.amount_total || 0) / 100).toFixed(2)}`,
      tenantId,
      metadata: {
        bookingId: booking.id,
        customerId: booking.customer.id,
        customerName: booking.customer.name,
        fieldName: booking.field.name,
        venueName: booking.field.venue.name,
        amount: session.amount_total,
        currency: session.currency,
        paymentIntentId: session.payment_intent,
      },
    });
  }

  private async handleCheckoutExpired(session: Stripe.Checkout.Session) {
    const { bookingId } = session.metadata || {};

    if (!bookingId) {
      console.log('⚠️  No bookingId in expired session metadata');
      return;
    }

    console.log(`⏰ Checkout session expired for booking: ${bookingId}`);

    // Optionally cancel the booking if checkout expired
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (booking && booking.status === 'PENDING') {
      await this.prisma.booking.update({
        where: { id: bookingId },
        data: { status: 'CANCELLED' },
      });
      console.log(`❌ Booking ${bookingId} cancelled due to expired checkout`);
    }
  }

  private async handlePaymentFailed(paymentIntent: Stripe.PaymentIntent) {
    const { bookingId } = paymentIntent.metadata || {};

    if (!bookingId) {
      console.log('⚠️  No bookingId in payment intent metadata');
      return;
    }

    console.log(`❌ Payment failed for booking: ${bookingId}`);

    // Optionally notify customer or take other action
    // For now, just log it
  }

  private async handleChargeRefunded(charge: Stripe.Charge, idempotencyKey: string) {
    const { bookingId, tenantId } = charge.metadata || {};

    if (!bookingId || !tenantId) {
      console.log('⚠️  Missing metadata in refund');
      return;
    }

    console.log(`💸 Processing refund for booking: ${bookingId}`);

    // Find the original payment and booking details
    const [payment, booking] = await Promise.all([
      this.prisma.payment.findFirst({
        where: { bookingId, status: 'completed' },
      }),
      this.prisma.booking.findFirst({
        where: { id: bookingId, tenantId },
        include: {
          field: { include: { venue: true } },
          customer: true,
        },
      }),
    ]);

    if (!payment) {
      console.log(`⚠️  No payment found for booking ${bookingId}`);
      return;
    }

    // Create refund record
    await this.prisma.payment.create({
      data: {
        tenantId,
        bookingId,
        provider: 'stripe',
        status: 'refunded',
        amount: -(charge.amount_refunded || 0), // Negative amount for refund
        externalRef: idempotencyKey,
      },
    });

    // Update booking status
    await this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'CANCELLED' },
    });

    console.log(`✅ Refund processed for booking ${bookingId}`);

    // Emitir notificación de reembolso al tenant
    if (booking) {
      await this.notificationsGateway.createAndEmit({
        type: NotificationType.BOOKING_REFUNDED,
        title: '💸 Reembolso procesado',
        message: `Reembolso de $${((charge.amount_refunded || 0) / 100).toFixed(2)} procesado para ${booking.customer.name} - ${booking.field.name}`,
        tenantId,
        metadata: {
          bookingId: booking.id,
          customerId: booking.customer.id,
          customerName: booking.customer.name,
          fieldName: booking.field.name,
          venueName: booking.field.venue.name,
          refundAmount: charge.amount_refunded,
          chargeId: charge.id,
        },
      });
    }
  }
}
