import { Controller, Get, Post, Put, Body, Param, Req, UseGuards } from '@nestjs/common';
import { VenuesService } from './venues.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CreateVenueDto, UpdateVenueDto } from './dto/venue.dto';
import { AuthenticatedRequest } from '../common/types/request.types';
import { SupabaseAuthGuard } from '../supabase/supabase-auth.guard';

@ApiTags('venues')
@ApiBearerAuth()
@UseGuards(SupabaseAuthGuard)
@Controller('venues')
export class VenuesController {
  constructor(private venuesService: VenuesService) {}

  @Get()
  list(@Req() req: AuthenticatedRequest) {
    return this.venuesService.findMany(req.tenantId!);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.venuesService.findOne(id);
  }

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() body: CreateVenueDto) {
    return this.venuesService.create(req.tenantId!, body);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() body: UpdateVenueDto) {
    return this.venuesService.update(id, body);
  }
}
