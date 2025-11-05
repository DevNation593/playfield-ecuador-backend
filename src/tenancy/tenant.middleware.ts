import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import * as jwt from 'jsonwebtoken';

declare global {
  namespace Express {
    interface Request {
      tenantId?: string;
    }
  }
}

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction) {
    // Try resolve tenant from subdomain: subdomain.example.com
    const host = req.headers.host || '';
    const parts = host.split('.');
    if (parts.length > 2) {
      req.tenantId = parts[0];
      return next();
    }

    // Otherwise try to decode JWT token (works with Supabase tokens too)
    // Note: This only decodes without verification to extract tenantId
    const auth = req.headers.authorization;
    if (auth && auth.startsWith('Bearer ')) {
      const token = auth.slice(7);
      try {
        const decoded: any = jwt.decode(token) || {};
        // For Supabase tokens, tenantId might be in user_metadata or app_metadata
        if (decoded.tenantId) {
          req.tenantId = decoded.tenantId;
        } else if (decoded.user_metadata?.tenantId) {
          req.tenantId = decoded.user_metadata.tenantId;
        } else if (decoded.app_metadata?.tenantId) {
          req.tenantId = decoded.app_metadata.tenantId;
        }
      } catch (e) {
        // ignore
      }
    }

    return next();
  }
}
