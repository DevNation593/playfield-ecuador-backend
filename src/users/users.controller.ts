import { Controller, Get, Post, Patch, Body, Param, Req, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Post('invite')
  invite(@Req() req: Request, @Body() body: { email: string; role: string; name: string }) {
    const tenantId = req.tenantId!;
    return this.usersService.invite(tenantId, body);
  }

  @Patch(':id/role')
  updateRole(@Param('id') id: string, @Body() body: { role: string }) {
    return this.usersService.updateRole(id, body.role);
  }

  @Get()
  list(@Req() req: Request) {
    return this.usersService.findMany(req.tenantId!);
  }
}
