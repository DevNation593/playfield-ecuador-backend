import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class VenuesService {
  constructor(private prisma: PrismaService) {}

  async create(tenantId: string, data: any) {
    // Validate tenant exists
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) {
      throw new NotFoundException(`Tenant with ID ${tenantId} not found`);
    }

    return this.prisma.venue.create({ data: { ...data, tenantId } });
  }

  findMany(tenantId: string) {
    return this.prisma.venue.findMany({ where: { tenantId }, include: { fields: true } });
  }

  async findOne(id: string) {
    const venue = await this.prisma.venue.findUnique({ where: { id }, include: { fields: true } });
    if (!venue) {
      throw new NotFoundException(`Venue with ID ${id} not found`);
    }
    return venue;
  }

  async update(id: string, data: any) {
    // Validate venue exists
    const venue = await this.prisma.venue.findUnique({ where: { id } });
    if (!venue) {
      throw new NotFoundException(`Venue with ID ${id} not found`);
    }

    return this.prisma.venue.update({ where: { id }, data });
  }
}
