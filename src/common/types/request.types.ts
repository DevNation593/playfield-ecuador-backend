import { Request as ExpressRequest } from 'express';

export interface AuthenticatedRequest extends ExpressRequest {
  user?: {
    id: string;
    email: string;
  };
  userType?: 'customer' | 'staff';
  tenantId?: string;
}
