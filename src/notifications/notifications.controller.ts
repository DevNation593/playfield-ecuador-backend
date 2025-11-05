import { Controller, Get, Post, Patch, Delete, Param, Query, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { SupabaseAuthGuard } from '../supabase/supabase-auth.guard';
import { AuthenticatedRequest } from '../common/types/request.types';
import { Request } from '@nestjs/common';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(SupabaseAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Obtener notificaciones del tenant' })
  @ApiResponse({ status: 200, description: 'Lista de notificaciones' })
  async findAll(
    @Request() req: AuthenticatedRequest,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    return this.notificationsService.findByTenant(
      req.tenantId!,
      limit ? +limit : 50,
      offset ? +offset : 0,
    );
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Obtener conteo de notificaciones no leídas' })
  @ApiResponse({ status: 200, description: 'Conteo de no leídas' })
  async getUnreadCount(@Request() req: AuthenticatedRequest) {
    const count = await this.notificationsService.getUnreadCount(req.tenantId!);
    return { count };
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Marcar notificación como leída' })
  @ApiResponse({ status: 200, description: 'Notificación marcada como leída' })
  async markAsRead(@Request() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.notificationsService.markAsRead(id, req.tenantId!);
  }

  @Post('mark-all-read')
  @ApiOperation({ summary: 'Marcar todas las notificaciones como leídas' })
  @ApiResponse({ status: 200, description: 'Todas las notificaciones marcadas como leídas' })
  async markAllAsRead(@Request() req: AuthenticatedRequest) {
    return this.notificationsService.markAllAsRead(req.tenantId!);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una notificación' })
  @ApiResponse({ status: 200, description: 'Notificación eliminada' })
  async delete(@Request() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.notificationsService.delete(id, req.tenantId!);
  }

  @Delete('clean/old')
  @ApiOperation({ summary: 'Limpiar notificaciones antiguas (>30 días)' })
  @ApiResponse({ status: 200, description: 'Notificaciones antiguas eliminadas' })
  async cleanOld(@Request() req: AuthenticatedRequest) {
    return this.notificationsService.cleanOld(req.tenantId!);
  }
}
