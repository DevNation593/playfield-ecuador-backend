import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class TenantsService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    // Check if subdomain already exists
    if (data.subdomain) {
      const existing = await this.prisma.tenant.findUnique({
        where: { subdomain: data.subdomain },
      });
      if (existing) {
        throw new ConflictException(`Subdomain ${data.subdomain} is already taken`);
      }
    }

    return this.prisma.tenant.create({ data });
  }

  async findOne(id: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id } });
    if (!tenant) {
      throw new NotFoundException(`Tenant with ID ${id} not found`);
    }
    return tenant;
  }

  async findBySubdomain(subdomain: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { subdomain },
      select: {
        id: true,
        name: true,
        subdomain: true,
        status: true,
        createdAt: true,
        // Don't expose sensitive data
      },
    });
    
    if (!tenant) {
      throw new NotFoundException(`Tenant with subdomain ${subdomain} not found`);
    }
    
    return tenant;
  }

  async update(id: string, data: any) {
    // Validate tenant exists
    const tenant = await this.prisma.tenant.findUnique({ where: { id } });
    if (!tenant) {
      throw new NotFoundException(`Tenant with ID ${id} not found`);
    }

    // If updating subdomain, check it's not taken
    if (data.subdomain && data.subdomain !== tenant.subdomain) {
      const existing = await this.prisma.tenant.findUnique({
        where: { subdomain: data.subdomain },
      });
      if (existing) {
        throw new ConflictException(`Subdomain ${data.subdomain} is already taken`);
      }
    }

    return this.prisma.tenant.update({ where: { id }, data });
  }
}
