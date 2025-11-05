import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class AvailabilityService {
  constructor(private prisma: PrismaService) {}

  async getSlots(fieldId: string, date: string) {
    // Parse date YYYY-MM-DD
    const day = new Date(date);
    const dayOfWeek = day.getDay();

    // Get field with venue opening hours and pricing rules
    const field = await this.prisma.field.findUnique({
      where: { id: fieldId },
      include: { venue: true, pricings: true },
    });

    if (!field) throw new Error('Field not found');

    const openingHours = field.venue.openingHours as any;
    const dayHours = openingHours?.[dayOfWeek] || { open: '08:00', close: '22:00' };

    // Generate 30-min slots
    const slots = [];
    let currentTime = this.parseTime(dayHours.open);
    const closeTime = this.parseTime(dayHours.close);

    while (currentTime < closeTime) {
      const startAt = new Date(day);
      startAt.setHours(Math.floor(currentTime / 60), currentTime % 60, 0, 0);
      const endAt = new Date(startAt);
      endAt.setMinutes(endAt.getMinutes() + 30);

      // Check if slot is available (no booking or blackout)
      const [bookings, blackouts] = await Promise.all([
        this.prisma.booking.findMany({
          where: {
            fieldId,
            status: { in: ['PENDING', 'CONFIRMED'] },
            startAt: { lt: endAt },
            endAt: { gt: startAt },
          },
        }),
        this.prisma.blackout.findMany({
          where: {
            OR: [
              { scope: 'FIELD', fieldId },
              { scope: 'VENUE', venueId: field.venueId },
            ],
            startAt: { lt: endAt },
            endAt: { gt: startAt },
          },
        }),
      ]);

      const available = bookings.length === 0 && blackouts.length === 0;

      // Find pricing rule
      const pricing = field.pricings.find((p) => p.dayOfWeek === dayOfWeek);
      const pricePerHour = pricing?.pricePerHour || 0;

      slots.push({
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        available,
        pricePerHalfHour: pricePerHour / 2,
      });

      currentTime += 30;
    }

    return slots;
  }

  private parseTime(timeStr: string): number {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  }
}
