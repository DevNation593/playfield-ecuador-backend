import { Controller, Get, Param, Query } from '@nestjs/common';
import { AvailabilityService } from './availability.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('availability')
@ApiBearerAuth()
@Controller('fields')
export class AvailabilityController {
  constructor(private availabilityService: AvailabilityService) {}

  @Get(':id/availability')
  getAvailability(@Param('id') id: string, @Query('date') date: string) {
    return this.availabilityService.getSlots(id, date);
  }
}
