import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean, MinLength, MaxLength } from 'class-validator';

export class CreateFieldDto {
  @ApiProperty({ example: 'Cancha de Fútbol 1', description: 'Name of the field' })
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'cm2abc123xyz456789012345', description: 'ID of the venue this field belongs to' })
  @IsString()
  venueId: string;

  @ApiPropertyOptional({ example: 'Césped sintético', description: 'Surface type of the field' })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  surface?: string;

  @ApiPropertyOptional({ example: '40x20 metros', description: 'Size dimensions of the field' })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  size?: string;

  @ApiPropertyOptional({ example: true, description: 'Whether the field has a roof' })
  @IsBoolean()
  @IsOptional()
  roofed?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Whether the field has lights' })
  @IsBoolean()
  @IsOptional()
  lights?: boolean;

  @ApiPropertyOptional({ example: 'https://example.com/photo.jpg', description: 'Photo URL of the field' })
  @IsString()
  @IsOptional()
  photoUrl?: string;
}

export class UpdateFieldDto {
  @ApiPropertyOptional({ example: 'Cancha de Fútbol 2' })
  @IsString()
  @IsOptional()
  @MinLength(3)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ example: 'Césped natural' })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  surface?: string;

  @ApiPropertyOptional({ example: '50x25 metros' })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  size?: string;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  roofed?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  lights?: boolean;

  @ApiPropertyOptional({ example: 'https://example.com/new-photo.jpg' })
  @IsString()
  @IsOptional()
  photoUrl?: string;
}
