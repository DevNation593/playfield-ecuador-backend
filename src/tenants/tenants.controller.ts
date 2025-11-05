import { Controller, Get, Post, Patch, Body, Param, UseGuards, Query } from '@nestjs/common';
import { TenantsService } from './tenants.service';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('tenants')
@Controller('tenants')
export class TenantsController {
  constructor(private tenantsService: TenantsService) {}

  @Get('public/by-subdomain')
  @ApiOperation({ summary: 'Get tenant info by subdomain (public endpoint)' })
  findBySubdomain(@Query('subdomain') subdomain: string) {
    return this.tenantsService.findBySubdomain(subdomain);
  }

  @ApiBearerAuth()
  @Post()
  create(@Body() body: any) {
    return this.tenantsService.create(body);
  }

  @ApiBearerAuth()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.tenantsService.findOne(id);
  }

  @ApiBearerAuth()
  @Patch(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.tenantsService.update(id, body);
  }
}
