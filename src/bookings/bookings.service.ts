import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { RedisService } from '../redis.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import { NotificationType } from '@prisma/client';

@Injectable()
export class BookingsService {
  constructor(
    private prisma: PrismaService, 
    private redis: RedisService,
    private notificationsGateway: NotificationsGateway,
  ) {}

  async create(tenantId: string, customerId: string, data: { fieldId: string; startAt: string; endAt: string }) {
    // Validate tenant exists
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) {
      throw new NotFoundException(`Tenant with ID ${tenantId} not found`);
    }

    // Validate customer exists
    const customer = await this.prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${customerId} not found`);
    }

    // Validate field exists and belongs to tenant
    const field = await this.prisma.field.findFirst({
      where: { id: data.fieldId, tenantId },
      include: { venue: true },
    });
    if (!field) {
      throw new NotFoundException(`Field with ID ${data.fieldId} not found or does not belong to this tenant`);
    }

    // Validate booking times
    const startAt = new Date(data.startAt);
    const endAt = new Date(data.endAt);
    
    if (startAt >= endAt) {
      throw new BadRequestException('End time must be after start time');
    }

    if (startAt < new Date()) {
      throw new BadRequestException('Cannot book in the past');
    }

    const lockKey = `lock:booking:${tenantId}:${data.fieldId}:${data.startAt}:${data.endAt}`;

    // Try acquire lock
    const acquired = await this.redis.acquireLock(lockKey, 10);
    if (!acquired) {
      throw new BadRequestException('Slot is being reserved by another user');
    }

    try {
      // Check for overlapping bookings
      const overlapping = await this.prisma.booking.findMany({
        where: {
          tenantId,
          fieldId: data.fieldId,
          status: { in: ['PENDING', 'CONFIRMED'] },
          startAt: { lt: new Date(data.endAt) },
          endAt: { gt: new Date(data.startAt) },
        },
      });

      if (overlapping.length > 0) {
        throw new BadRequestException('Slot already booked');
      }

      // Create booking with hold expiry (15 min)
      const holdExpiresAt = new Date();
      holdExpiresAt.setMinutes(holdExpiresAt.getMinutes() + 15);

      const booking = await this.prisma.booking.create({
        data: {
          tenantId,
          customerId,
          fieldId: data.fieldId,
          startAt: new Date(data.startAt),
          endAt: new Date(data.endAt),
          status: 'PENDING',
          holdExpiresAt,
        },
        include: {
          field: { include: { venue: true } },
          customer: true,
        },
      });

      // Emitir notificación al tenant en tiempo real
      await this.notificationsGateway.createAndEmit({
        type: NotificationType.NEW_BOOKING,
        title: '🎾 Nueva reserva recibida',
        message: `${customer.name} ha reservado ${field.name} en ${field.venue.name} para el ${startAt.toLocaleDateString('es-EC')} a las ${startAt.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })}`,
        tenantId,
        metadata: {
          bookingId: booking.id,
          customerId: customer.id,
          customerName: customer.name,
          fieldId: field.id,
          fieldName: field.name,
          venueName: field.venue.name,
          startAt: booking.startAt.toISOString(),
          endAt: booking.endAt.toISOString(),
        },
      });

      return booking;
    } finally {
      await this.redis.releaseLock(lockKey);
    }
  }

  async cancel(bookingId: string) {
    // Validate booking exists
    const booking = await this.prisma.booking.findUnique({ 
      where: { id: bookingId },
      include: {
        field: { include: { venue: true } },
        customer: true,
      }
    });
    if (!booking) {
      throw new NotFoundException(`Booking with ID ${bookingId} not found`);
    }

    const now = new Date();
    const hoursUntil = (booking.startAt.getTime() - now.getTime()) / 1000 / 3600;

    let refundPercent = 0;
    if (hoursUntil > 24) refundPercent = 100;
    else if (hoursUntil > 6) refundPercent = 50;

    // Update booking status
    await this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'CANCELLED' },
    });

    // Emitir notificación de cancelación al tenant
    await this.notificationsGateway.createAndEmit({
      type: NotificationType.BOOKING_CANCELLED,
      title: '❌ Reserva cancelada',
      message: `${booking.customer.name} ha cancelado la reserva de ${booking.field.name} en ${booking.field.venue.name} para el ${booking.startAt.toLocaleDateString('es-EC')}`,
      tenantId: booking.tenantId,
      metadata: {
        bookingId: booking.id,
        customerId: booking.customer.id,
        customerName: booking.customer.name,
        fieldName: booking.field.name,
        venueName: booking.field.venue.name,
        refundPercent,
      },
    });

    return { refundPercent };
  }

  findMany(tenantId: string) {
    return this.prisma.booking.findMany({ where: { tenantId }, include: { field: true, customer: true } });
  }

  findByCustomer(customerId: string) {
    return this.prisma.booking.findMany({ 
      where: { customerId }, 
      include: { field: true, customer: true } 
    });
  }
}
