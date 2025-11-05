import { Controller, Get, Query, Req } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';

@ApiTags('reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('occupancy')
  getOccupancy(@Req() req: Request, @Query('from') from: string, @Query('to') to: string, @Query('venueId') venueId?: string) {
    return this.reportsService.getOccupancy(req.tenantId!, from, to, venueId);
  }

  @Get('revenue')
  getRevenue(@Req() req: Request, @Query('from') from: string, @Query('to') to: string, @Query('venueId') venueId?: string) {
    return this.reportsService.getRevenue(req.tenantId!, from, to, venueId);
  }
}
