import { Injectable, OnModuleInit } from '@nestjs/common';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SupabaseService implements OnModuleInit {
  private supabase: SupabaseClient;

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
    const supabaseKey = this.configService.get<string>('SUPABASE_ANON_KEY');

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY must be defined in environment');
    }

    this.supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: false,
      },
    });
  }

  getClient(): SupabaseClient {
    return this.supabase;
  }

  // Auth helpers
  async signUp(email: string, password: string, metadata?: Record<string, any>) {
    return this.supabase.auth.signUp({
      email,
      password,
      options: { 
        data: metadata,
        emailRedirectTo: `${this.configService.get('WEBAPP_ORIGIN')}/auth/callback`,
      },
    });
  }

  async signIn(email: string, password: string) {
    return this.supabase.auth.signInWithPassword({
      email,
      password,
    });
  }

  async signOut() {
    return this.supabase.auth.signOut();
  }

  async getUser(accessToken: string) {
    return this.supabase.auth.getUser(accessToken);
  }

  async updateUser(accessToken: string, attributes: { data?: Record<string, any> }) {
    // Create a new client with the user's access token for admin operations
    const adminClient = createClient(
      this.configService.get<string>('SUPABASE_URL')!,
      this.configService.get<string>('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    // Get user ID from token first
    const { data: userData } = await this.supabase.auth.getUser(accessToken);
    
    if (!userData.user) {
      throw new Error('Invalid token');
    }

    // Update user metadata using admin client
    return adminClient.auth.admin.updateUserById(userData.user.id, {
      app_metadata: attributes.data,
    });
  }

  // Storage helpers
  async uploadFile(bucket: string, path: string, file: File | Buffer, options?: any): Promise<any> {
    return this.supabase.storage.from(bucket).upload(path, file, options);
  }

  async getPublicUrl(bucket: string, path: string): Promise<any> {
    return this.supabase.storage.from(bucket).getPublicUrl(path);
  }

  async getSignedUrl(bucket: string, path: string, expiresIn: number = 3600): Promise<any> {
    return this.supabase.storage.from(bucket).createSignedUrl(path, expiresIn);
  }

  async deleteFile(bucket: string, path: string): Promise<any> {
    return this.supabase.storage.from(bucket).remove([path]);
  }

  // Database helpers (if you want to use Supabase DB instead of Prisma)
  async query(table: string): Promise<any> {
    return this.supabase.from(table);
  }

  // Realtime subscriptions
  channel(channelName: string) {
    return this.supabase.channel(channelName);
  }
}
