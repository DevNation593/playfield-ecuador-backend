import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber, IsObject, MinLength, MaxLength } from 'class-validator';

export class CreateVenueDto {
  @ApiProperty({ example: 'Complejo Deportivo XYZ', description: 'Name of the venue' })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ example: 'Av. Principal 123', description: 'Physical address' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  address?: string;

  @ApiPropertyOptional({ example: -2.1709, description: 'Latitude coordinate' })
  @IsNumber()
  @IsOptional()
  lat?: number;

  @ApiPropertyOptional({ example: -79.9224, description: 'Longitude coordinate' })
  @IsNumber()
  @IsOptional()
  lng?: number;

  @ApiPropertyOptional({ 
    example: { monday: '08:00-22:00', tuesday: '08:00-22:00' },
    description: 'Opening hours per day' 
  })
  @IsObject()
  @IsOptional()
  openingHours?: object;
}

export class UpdateVenueDto {
  @ApiPropertyOptional({ example: 'Complejo Deportivo ABC' })
  @IsString()
  @IsOptional()
  @MinLength(3)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ example: 'Av. Secundaria 456' })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  address?: string;

  @ApiPropertyOptional({ example: -2.2000 })
  @IsNumber()
  @IsOptional()
  lat?: number;

  @ApiPropertyOptional({ example: -79.9000 })
  @IsNumber()
  @IsOptional()
  lng?: number;

  @ApiPropertyOptional({ 
    example: { monday: '07:00-23:00' }
  })
  @IsObject()
  @IsOptional()
  openingHours?: object;
}
