import { Module } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { BookingsController } from './bookings.controller';
import { PrismaService } from '../prisma.service';
import { RedisService } from '../redis.service';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({ 
  imports: [NotificationsModule],
  providers: [BookingsService, PrismaService, RedisService], 
  controllers: [BookingsController] 
})
export class BookingsModule {}
