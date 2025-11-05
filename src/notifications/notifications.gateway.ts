import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { NotificationsService, CreateNotificationData } from './notifications.service';

/**
 * WebSocket Gateway para notificaciones en tiempo real
 * 
 * Los clientes se conectan y se unen automáticamente a una "room" según su tenantId
 * Cuando se emite una notificación, solo los usuarios del tenant correspondiente la reciben
 */
@WebSocketGateway({
  cors: {
    origin: [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3031',
      'http://localhost:5173',
      'http://localhost:5174',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001',
      'http://127.0.0.1:3031',
      'http://127.0.0.1:5173',
      process.env.WEBAPP_ORIGIN || 'http://localhost:3000',
    ],
    credentials: true,
    methods: ['GET', 'POST'],
  },
  namespace: '/notifications',
  transports: ['websocket', 'polling'],
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationsGateway.name);

  constructor(private notificationsService: NotificationsService) {}

  /**
   * Maneja nuevas conexiones de clientes
   */
  async handleConnection(client: Socket) {
    try {
      // Extraer tenantId del query string o headers
      const tenantId = client.handshake.query.tenantId as string;
      const userId = client.handshake.query.userId as string;

      if (!tenantId) {
        this.logger.warn(`Client ${client.id} attempted to connect without tenantId`);
        client.disconnect();
        return;
      }

      // Unir al cliente a la room del tenant
      await client.join(`tenant:${tenantId}`);
      
      if (userId) {
        await client.join(`user:${userId}`);
      }

      // Guardar datos en el socket para uso posterior
      client.data.tenantId = tenantId;
      client.data.userId = userId;

      this.logger.log(`Client ${client.id} connected to tenant:${tenantId}`);

      // Enviar conteo de notificaciones no leídas al conectar
      const unreadCount = await this.notificationsService.getUnreadCount(tenantId);
      client.emit('unread-count', { count: unreadCount });
    } catch (error) {
      this.logger.error(`Error handling connection: ${error.message}`);
      client.disconnect();
    }
  }

  /**
   * Maneja desconexiones de clientes
   */
  handleDisconnect(client: Socket) {
    this.logger.log(`Client ${client.id} disconnected`);
  }

  /**
   * Permite al cliente solicitar el conteo de no leídas
   */
  @SubscribeMessage('get-unread-count')
  async handleGetUnreadCount(@ConnectedSocket() client: Socket) {
    const tenantId = client.data.tenantId;
    if (!tenantId) return;

    const unreadCount = await this.notificationsService.getUnreadCount(tenantId);
    client.emit('unread-count', { count: unreadCount });
  }

  /**
   * Permite al cliente marcar una notificación como leída
   */
  @SubscribeMessage('mark-as-read')
  async handleMarkAsRead(
    @MessageBody() data: { notificationId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const tenantId = client.data.tenantId;
    if (!tenantId) return;

    try {
      await this.notificationsService.markAsRead(data.notificationId, tenantId);
      
      // Actualizar conteo de no leídas
      const unreadCount = await this.notificationsService.getUnreadCount(tenantId);
      client.emit('unread-count', { count: unreadCount });
    } catch (error) {
      this.logger.error(`Error marking notification as read: ${error.message}`);
    }
  }

  /**
   * Emite una notificación a todos los clientes de un tenant
   */
  async emitToTenant(tenantId: string, notification: any) {
    this.server.to(`tenant:${tenantId}`).emit('notification', notification);
    this.logger.log(`Notification emitted to tenant:${tenantId}`);
  }

  /**
   * Emite una notificación a un usuario específico
   */
  async emitToUser(userId: string, notification: any) {
    this.server.to(`user:${userId}`).emit('notification', notification);
    this.logger.log(`Notification emitted to user:${userId}`);
  }

  /**
   * Crea y emite una notificación
   */
  async createAndEmit(data: CreateNotificationData) {
    try {
      // Guardar en base de datos
      const notification = await this.notificationsService.create(data);

      // Emitir por WebSocket
      if (data.userId) {
        await this.emitToUser(data.userId, notification);
      } else {
        await this.emitToTenant(data.tenantId, notification);
      }

      // Actualizar conteo de no leídas para todos los clientes del tenant
      const unreadCount = await this.notificationsService.getUnreadCount(data.tenantId);
      this.server.to(`tenant:${data.tenantId}`).emit('unread-count', { count: unreadCount });

      return notification;
    } catch (error) {
      this.logger.error(`Error creating and emitting notification: ${error.message}`);
      throw error;
    }
  }
}
