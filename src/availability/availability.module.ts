import { Module } from '@nestjs/common';
import { AvailabilityService } from './availability.service';
import { AvailabilityController } from './availability.controller';
import { PrismaService } from '../prisma.service';

@Module({ providers: [AvailabilityService, PrismaService], controllers: [AvailabilityController] })
export class AvailabilityModule {}
