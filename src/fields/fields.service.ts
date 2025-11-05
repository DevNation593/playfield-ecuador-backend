import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { SupabaseStorageService } from '../supabase/supabase-storage.service';

@Injectable()
export class FieldsService {
  constructor(
    private prisma: PrismaService,
    private storageService: SupabaseStorageService,
  ) {}

  async create(tenantId: string, data: any) {
    // Validate tenant exists
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) {
      throw new NotFoundException(`Tenant with ID ${tenantId} not found`);
    }

    // Validate venue exists and belongs to tenant
    if (data.venueId) {
      const venue = await this.prisma.venue.findFirst({
        where: { id: data.venueId, tenantId },
      });
      if (!venue) {
        throw new NotFoundException(`Venue with ID ${data.venueId} not found or does not belong to this tenant`);
      }
    }

    return this.prisma.field.create({ data: { ...data, tenantId } });
  }

  findMany(tenantId: string, venueId?: string) {
    return this.prisma.field.findMany({ where: { tenantId, ...(venueId && { venueId }) } });
  }

  async findOne(id: string) {
    const field = await this.prisma.field.findUnique({ where: { id } });
    if (!field) {
      throw new NotFoundException(`Field with ID ${id} not found`);
    }
    return field;
  }

  async update(id: string, data: any) {
    // Validate field exists
    const field = await this.prisma.field.findUnique({ where: { id } });
    if (!field) {
      throw new NotFoundException(`Field with ID ${id} not found`);
    }

    // If updating venueId, validate new venue exists and belongs to same tenant
    if (data.venueId && data.venueId !== field.venueId) {
      const venue = await this.prisma.venue.findFirst({
        where: { id: data.venueId, tenantId: field.tenantId },
      });
      if (!venue) {
        throw new NotFoundException(`Venue with ID ${data.venueId} not found or does not belong to this tenant`);
      }
    }

    return this.prisma.field.update({ where: { id }, data });
  }

  /**
   * Get upload URL for field photo using Supabase Storage
   */
  async getUploadUrl(tenantId: string, fieldId: string, fileName: string): Promise<string> {
    // Generate path for the file
    const path = await this.storageService.getUploadUrl(tenantId, fieldId, fileName);
    return path;
  }

  /**
   * Upload file to Supabase Storage
   */
  async uploadFile(
    tenantId: string,
    fieldId: string,
    file: Buffer,
    fileName: string,
    contentType: string = 'image/jpeg',
  ) {
    const path = await this.storageService.getUploadUrl(tenantId, fieldId, fileName);
    return this.storageService.uploadFile(path, file, contentType);
  }

  /**
   * Get public URL for a field photo
   */
  async getPhotoUrl(path: string): Promise<string> {
    return this.storageService.getPublicUrl(path);
  }

  /**
   * Delete field photo from storage
   */
  async deletePhoto(path: string): Promise<void> {
    return this.storageService.deleteFile(path);
  }
}
