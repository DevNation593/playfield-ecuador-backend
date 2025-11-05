import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async getOccupancy(tenantId: string, from: string, to: string, venueId?: string) {
    const bookings = await this.prisma.booking.findMany({
      where: {
        tenantId,
        status: 'CONFIRMED',
        startAt: { gte: new Date(from) },
        endAt: { lte: new Date(to) },
        ...(venueId && { field: { venueId } }),
      },
      include: { field: true },
    });

    const totalHours = bookings.reduce((sum, b) => {
      return sum + (b.endAt.getTime() - b.startAt.getTime()) / 1000 / 3600;
    }, 0);

    return { totalBookings: bookings.length, totalHours };
  }

  async getRevenue(tenantId: string, from: string, to: string, venueId?: string) {
    const payments = await this.prisma.payment.findMany({
      where: {
        tenantId,
        status: 'completed',
        createdAt: { gte: new Date(from), lte: new Date(to) },
        ...(venueId && { booking: { field: { venueId } } }),
      },
    });

    const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
    return { totalRevenue, count: payments.length };
  }
}
