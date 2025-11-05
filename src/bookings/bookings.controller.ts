import { Controller, Get, Post, Patch, Body, Param, Req } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CreateBookingDto, UpdateBookingDto } from './dto/booking.dto';
import { AuthenticatedRequest } from '../common/types/request.types';

@ApiTags('bookings')
@ApiBearerAuth()
@Controller('bookings')
export class BookingsController {
  constructor(private bookingsService: BookingsService) {}

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() body: CreateBookingDto) {
    // For customers, use their own ID. For staff, customerId must be provided separately
    const customerId = req.userType === 'customer' ? req.user!.id : req.body.customerId;
    
    return this.bookingsService.create(req.tenantId!, customerId, {
      fieldId: body.fieldId,
      startAt: body.startTime,
      endAt: body.endTime,
    });
  }

  @Patch(':id/cancel')
  cancel(@Param('id') id: string) {
    return this.bookingsService.cancel(id);
  }

  @Get()
  list(@Req() req: AuthenticatedRequest) {
    // Customers only see their own bookings
    if (req.userType === 'customer') {
      return this.bookingsService.findByCustomer(req.user!.id);
    }
    
    // Staff sees all bookings for their tenant
    return this.bookingsService.findMany(req.tenantId!);
  }
}
