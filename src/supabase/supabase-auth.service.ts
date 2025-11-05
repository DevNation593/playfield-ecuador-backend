import { Injectable, UnauthorizedException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { PrismaService } from '../prisma.service';

@Injectable()
export class SupabaseAuthService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Register a new tenant with Supabase Auth
   */
  async registerTenant(data: {
    email: string;
    password: string;
    name: string;
    tenantName: string;
  }) {
    // 1. Create user in Supabase Auth
    const { data: authData, error: authError } = await this.supabase.signUp(
      data.email,
      data.password,
      {
        full_name: data.name,
        tenant_name: data.tenantName,
      },
    );

    if (authError || !authData.user) {
      throw new UnauthorizedException(authError?.message || 'Registration failed');
    }

    // 2. Create tenant in database
    const tenant = await this.prisma.tenant.create({
      data: {
        name: data.tenantName,
        status: 'ACTIVE',
      },
    });

    // 3. Create user in database linked to Supabase Auth ID
    const user = await this.prisma.user.create({
      data: {
        tenantId: tenant.id,
        name: data.name,
        email: data.email,
        passwordHash: authData.user.id, // Store Supabase user ID instead of password
        role: 'OWNER',
      },
    });

    // 4. Update Supabase user metadata with tenantId and role
    // This is crucial for RLS policies in Storage
    try {
      await this.supabase.updateUser(authData.session?.access_token || '', {
        data: {
          tenantId: tenant.id,
          role: 'OWNER',
          full_name: data.name,
          tenant_name: data.tenantName,
        },
      });
    } catch (error) {
      // Non-critical, log but don't fail registration
      console.warn('Failed to update user metadata:', error);
    }

    return {
      user: authData.user,
      session: authData.session,
      tenant,
      profile: user,
    };
  }

  /**
   * Login with Supabase Auth - handles both staff users and customers
   */
  async login(email: string, password: string) {
    const { data, error } = await this.supabase.signIn(email, password);

    if (error || !data.user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Try to find as staff user first
    const user = await this.prisma.user.findFirst({
      where: { email },
      include: { tenant: true },
    });

    if (user) {
      // Staff user (OWNER, MANAGER, etc.)
      return {
        access_token: data.session?.access_token,
        refresh_token: data.session?.refresh_token,
        user: data.user,
        profile: user,
        userType: 'staff',
      };
    }

    // Try to find as customer
    const customer = await this.prisma.customer.findUnique({
      where: { email },
    });

    if (customer) {
      // Customer user
      return {
        access_token: data.session?.access_token,
        refresh_token: data.session?.refresh_token,
        user: data.user,
        profile: customer,
        userType: 'customer',
      };
    }

    throw new UnauthorizedException('User not found in database');
  }

  /**
   * Get user from access token - handles both staff and customers
   */
  async getUserFromToken(accessToken: string) {
    const { data, error } = await this.supabase.getUser(accessToken);

    if (error || !data.user) {
      throw new UnauthorizedException('Invalid token');
    }

    // Try staff user first
    const user = await this.prisma.user.findFirst({
      where: { email: data.user.email },
      include: { tenant: true },
    });

    if (user) {
      return { supabaseUser: data.user, profile: user, userType: 'staff' };
    }

    // Try customer
    const customer = await this.prisma.customer.findUnique({
      where: { email: data.user.email || '' },
    });

    if (customer) {
      return { supabaseUser: data.user, profile: customer, userType: 'customer' };
    }

    throw new UnauthorizedException('User not found in database');
  }

  /**
   * Register a new customer (normal user) - GLOBAL, not tied to any tenant
   */
  async registerCustomer(data: {
    email: string;
    password: string;
    name: string;
    phone?: string;
  }) {
    // 1. Check if customer already exists (global email uniqueness)
    const existingCustomer = await this.prisma.customer.findUnique({
      where: { email: data.email },
    });

    if (existingCustomer) {
      throw new UnauthorizedException('Email already registered');
    }

    // 2. Create customer in Supabase Auth
    const { data: authData, error: authError } = await this.supabase.signUp(
      data.email,
      data.password,
      {
        full_name: data.name,
        user_type: 'customer',
      },
    );

    if (authError || !authData.user) {
      throw new UnauthorizedException(authError?.message || 'Registration failed');
    }

    // 3. Create customer in database
    const customer = await this.prisma.customer.create({
      data: {
        id: authData.user.id, // Use Supabase user ID as primary key
        name: data.name,
        email: data.email,
        phone: data.phone,
        passwordHash: authData.user.id, // Store Supabase user ID
      },
    });

    // 4. Update Supabase user metadata
    try {
      await this.supabase.updateUser(authData.session?.access_token || '', {
        data: {
          customerId: customer.id,
          user_type: 'customer',
          full_name: data.name,
        },
      });
    } catch (error) {
      console.warn('Failed to update user metadata:', error);
    }

    return {
      user: authData.user,
      session: authData.session,
      profile: customer,
    };
  }

  /**
   * Register a new customer - simplified (subdomain removed, not needed)
   */
  async registerCustomerBySubdomain(data: {
    email: string;
    password: string;
    name: string;
    subdomain: string;
  }) {
    // Subdomain is no longer relevant since customers are global
    // Just call registerCustomer
    return this.registerCustomer({
      email: data.email,
      password: data.password,
      name: data.name,
    });
  }

  /**
   * Logout - validates token and confirms successful logout
   * Note: In a stateless JWT setup, logout is primarily client-side (delete token)
   * But we validate the token is authentic before confirming logout
   */
  async logout(accessToken?: string) {
    // Validate token if provided
    if (accessToken) {
      const { error } = await this.supabase.getUser(accessToken);
      if (error) {
        throw new UnauthorizedException('Invalid or expired token');
      }
    }
    
    // Return success - client should delete the token
    return {
      message: 'Logged out successfully',
      success: true,
    };
  }
}
