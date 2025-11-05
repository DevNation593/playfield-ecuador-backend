import { Module } from '@nestjs/common';
import { VenuesService } from './venues.service';
import { VenuesController } from './venues.controller';
import { PrismaService } from '../prisma.service';
import { SupabaseModule } from '../supabase/supabase.module';

@Module({ 
  imports: [SupabaseModule],
  providers: [VenuesService, PrismaService], 
  controllers: [VenuesController] 
})
export class VenuesModule {}
