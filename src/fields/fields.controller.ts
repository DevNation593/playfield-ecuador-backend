import { Controller, Get, Post, Put, Body, Param, Query, Req, UseGuards } from '@nestjs/common';
import { FieldsService } from './fields.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CreateFieldDto, UpdateFieldDto } from './dto/field.dto';
import { AuthenticatedRequest } from '../common/types/request.types';
import { SupabaseAuthGuard } from '../supabase/supabase-auth.guard';

@ApiTags('fields')
@ApiBearerAuth()
@UseGuards(SupabaseAuthGuard)
@Controller('fields')
export class FieldsController {
  constructor(private fieldsService: FieldsService) {}

  @Get()
  list(@Req() req: AuthenticatedRequest, @Query('venueId') venueId?: string) {
    return this.fieldsService.findMany(req.tenantId!, venueId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.fieldsService.findOne(id);
  }

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() body: CreateFieldDto) {
    return this.fieldsService.create(req.tenantId!, body);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() body: UpdateFieldDto) {
    return this.fieldsService.update(id, body);
  }

  @Post('upload-url')
  async getUploadUrl(
    @Req() req: AuthenticatedRequest,
    @Body() body: { fieldId: string; fileName: string },
  ) {
    const path = await this.fieldsService.getUploadUrl(
      req.tenantId!,
      body.fieldId,
      body.fileName,
    );
    return { path, message: 'Use this path to upload your file to Supabase Storage' };
  }

  @Get('photo/:path')
  async getPhotoUrl(@Param('path') path: string) {
    const url = await this.fieldsService.getPhotoUrl(path);
    return { url };
  }
}
