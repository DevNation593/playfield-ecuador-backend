import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CreateCheckoutDto {
  @ApiProperty({ 
    example: 'uuid-booking-id',
    description: 'ID of the booking to create checkout session for' 
  })
  @IsUUID()
  bookingId: string;
}
