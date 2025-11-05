import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import * as argon2 from 'argon2';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async invite(tenantId: string, data: { email: string; role: string; name: string }) {
    // Validate tenant exists
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) {
      throw new NotFoundException(`Tenant with ID ${tenantId} not found`);
    }

    // Check if user with email already exists in this tenant
    const existingUser = await this.prisma.user.findFirst({
      where: { tenantId, email: data.email },
    });
    if (existingUser) {
      throw new ConflictException(`User with email ${data.email} already exists in this tenant`);
    }

    // Validate role
    const validRoles = ['OWNER', 'MANAGER', 'OPERATOR', 'VIEWER'];
    if (!validRoles.includes(data.role)) {
      throw new BadRequestException(`Invalid role: ${data.role}. Must be one of: ${validRoles.join(', ')}`);
    }

    // In production, generate temp password and send invite email
    const tempPassword = Math.random().toString(36).slice(-8);
    const passwordHash = await argon2.hash(tempPassword);
    const user = await this.prisma.user.create({
      data: { tenantId, email: data.email, name: data.name, role: data.role as any, passwordHash },
    });
    return { user, tempPassword }; // in production, only return user and send email
  }

  async updateRole(userId: string, role: string) {
    // Validate user exists
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    // Validate role
    const validRoles = ['OWNER', 'MANAGER', 'OPERATOR', 'VIEWER'];
    if (!validRoles.includes(role)) {
      throw new BadRequestException(`Invalid role: ${role}. Must be one of: ${validRoles.join(', ')}`);
    }

    return this.prisma.user.update({ where: { id: userId }, data: { role: role as any } });
  }

  findMany(tenantId: string) {
    return this.prisma.user.findMany({ where: { tenantId } });
  }
}
