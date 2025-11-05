import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SupabaseService } from './supabase.service';
import { SupabaseAuthService } from './supabase-auth.service';
import { SupabaseStorageService } from './supabase-storage.service';
import { SupabaseAuthGuard } from './supabase-auth.guard';
import { SupabaseAuthController } from './supabase-auth.controller';
import { PrismaService } from '../prisma.service';

@Global()
@Module({
  imports: [ConfigModule],
  controllers: [SupabaseAuthController],
  providers: [
    SupabaseService,
    SupabaseAuthService,
    SupabaseStorageService,
    SupabaseAuthGuard,
    PrismaService,
  ],
  exports: [
    SupabaseService,
    SupabaseAuthService,
    SupabaseStorageService,
    SupabaseAuthGuard,
  ],
})
export class SupabaseModule {}
