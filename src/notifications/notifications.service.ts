import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { NotificationType } from '@prisma/client';

export interface CreateNotificationData {
  type: NotificationType;
  title: string;
  message: string;
  tenantId: string;
  userId?: string;
  metadata?: any;
}

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Crea una notificación en la base de datos
   */
  async create(data: CreateNotificationData) {
    return this.prisma.notification.create({
      data: {
        type: data.type,
        title: data.title,
        message: data.message,
        tenantId: data.tenantId,
        userId: data.userId,
        metadata: data.metadata,
      },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            subdomain: true,
          },
        },
      },
    });
  }

  /**
   * Obtiene todas las notificaciones de un tenant
   */
  async findByTenant(tenantId: string, limit = 50, offset = 0) {
    const [notifications, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.notification.count({
        where: { tenantId },
      }),
    ]);

    return {
      notifications,
      total,
      unreadCount: await this.getUnreadCount(tenantId),
    };
  }

  /**
   * Obtiene el conteo de notificaciones no leídas
   */
  async getUnreadCount(tenantId: string): Promise<number> {
    return this.prisma.notification.count({
      where: {
        tenantId,
        isRead: false,
      },
    });
  }

  /**
   * Marca una notificación como leída
   */
  async markAsRead(id: string, tenantId: string) {
    return this.prisma.notification.update({
      where: {
        id,
        tenantId, // Asegura que solo pueda modificar sus propias notificaciones
      },
      data: {
        isRead: true,
      },
    });
  }

  /**
   * Marca todas las notificaciones como leídas
   */
  async markAllAsRead(tenantId: string) {
    return this.prisma.notification.updateMany({
      where: {
        tenantId,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });
  }

  /**
   * Elimina una notificación
   */
  async delete(id: string, tenantId: string) {
    return this.prisma.notification.delete({
      where: {
        id,
        tenantId,
      },
    });
  }

  /**
   * Limpia notificaciones antiguas (más de 30 días)
   */
  async cleanOld(tenantId: string, daysOld = 30) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    return this.prisma.notification.deleteMany({
      where: {
        tenantId,
        createdAt: {
          lt: cutoffDate,
        },
        isRead: true, // Solo eliminar las leídas
      },
    });
  }
}
