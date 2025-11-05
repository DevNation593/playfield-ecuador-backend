import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNumber, IsUUID, IsDateString, IsOptional, Min } from 'class-validator';

export class CreateBookingDto {
  @ApiProperty({ example: 'uuid-field-id', description: 'ID of the field to book' })
  @IsUUID()
  fieldId: string;

  @ApiProperty({ example: '2025-10-31T10:00:00Z', description: 'Start time of the booking' })
  @IsDateString()
  startTime: string;

  @ApiProperty({ example: '2025-10-31T12:00:00Z', description: 'End time of the booking' })
  @IsDateString()
  endTime: string;

  @ApiPropertyOptional({ example: 80, description: 'Total price for the booking' })
  @IsNumber()
  @IsOptional()
  @Min(0)
  totalPrice?: number;

  @ApiPropertyOptional({ example: 'Torneo interno', description: 'Optional notes about the booking' })
  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateBookingDto {
  @ApiPropertyOptional({ example: '2025-10-31T11:00:00Z' })
  @IsDateString()
  @IsOptional()
  startTime?: string;

  @ApiPropertyOptional({ example: '2025-10-31T13:00:00Z' })
  @IsDateString()
  @IsOptional()
  endTime?: string;

  @ApiPropertyOptional({ example: 'CONFIRMED', enum: ['PENDING', 'CONFIRMED', 'CANCELLED'] })
  @IsString()
  @IsOptional()
  status?: string;

  @ApiPropertyOptional({ example: 'Torneo cancelado' })
  @IsString()
  @IsOptional()
  notes?: string;
}
