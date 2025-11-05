import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { SupabaseAuthService } from './supabase-auth.service';

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  constructor(private readonly supabaseAuth: SupabaseAuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedException('No authorization header');
    }

    const [bearer, token] = authHeader.split(' ');

    if (bearer !== 'Bearer' || !token) {
      throw new UnauthorizedException('Invalid authorization header format');
    }

    try {
      const { supabaseUser, profile } = await this.supabaseAuth.getUserFromToken(token);
      
      // Attach user data to request
      request.user = {
        id: profile?.id,
        email: supabaseUser.email,
        tenantId: 'tenantId' in profile ? profile.tenantId : undefined,
        role: 'role' in profile ? profile.role : undefined,
        supabaseId: supabaseUser.id,
      };

      // For multi-tenant middleware
      request.tenantId = 'tenantId' in profile ? profile.tenantId : undefined;

      return true;
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
