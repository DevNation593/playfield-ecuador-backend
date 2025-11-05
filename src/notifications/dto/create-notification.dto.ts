import { IsString, IsEnum, IsOptional, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum NotificationType {
  NEW_BOOKING = 'NEW_BOOKING',
  PAYMENT_CONFIRMED = 'PAYMENT_CONFIRMED',
  BOOKING_CANCELLED = 'BOOKING_CANCELLED',
  BOOKING_REFUNDED = 'BOOKING_REFUNDED',
  BOOKING_REMINDER = 'BOOKING_REMINDER',
  SYSTEM_ALERT = 'SYSTEM_ALERT',
}

export class CreateNotificationDto {
  @ApiProperty({ enum: NotificationType })
  @IsEnum(NotificationType)
  type: NotificationType;

  @ApiProperty({ example: 'Nueva reserva recibida' })
  @IsString()
  title: string;

  @ApiProperty({ example: 'Juan Pérez ha reservado Cancha 1 para el 30/10 a las 18:00' })
  @IsString()
  message: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  userId?: string;

  @ApiProperty({ required: false })
  @IsObject()
  @IsOptional()
  metadata?: any;
}
