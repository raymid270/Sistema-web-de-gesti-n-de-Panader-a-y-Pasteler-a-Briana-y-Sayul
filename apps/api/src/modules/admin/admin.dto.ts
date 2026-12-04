import { Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { EstadoPedido } from '@prisma/client';

export class ProductDto {
  @IsString() @MinLength(2) @MaxLength(180)
  nombre!: string;

  @IsOptional() @IsString() @MaxLength(10000)
  descripcion?: string | null;

  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(99999999)
  precio!: number;

  @IsOptional() @IsString() @MaxLength(2048)
  imagenUrl?: string | null;

  @IsOptional() @IsString() @MaxLength(80)
  sku?: string | null;

  @Type(() => Number) @IsInt() @Min(0) @Max(1000000)
  stock!: number;

  @IsOptional() @IsBoolean()
  destacado?: boolean;

  @IsOptional() @IsBoolean()
  activo?: boolean;

  @Type(() => Number) @IsInt() @Min(0) @Max(1000000)
  orden!: number;

  @IsString() @MinLength(1) @MaxLength(30)
  categoriaId!: string;
}

export class CategoryDto {
  @IsString() @MinLength(2) @MaxLength(100)
  nombre!: string;

  @IsOptional() @IsString() @MaxLength(500)
  descripcion?: string | null;

  @IsOptional() @IsBoolean()
  activa?: boolean;

  @Type(() => Number) @IsInt() @Min(0) @Max(1000000)
  orden!: number;
}

export class OrderStatusDto {
  @IsEnum(EstadoPedido)
  estado!: EstadoPedido;
}

export class BusinessSettingsDto {
  @IsString() @MinLength(2) @MaxLength(160)
  nombreComercial!: string;

  @IsString() @Matches(/^51\d{9}$/)
  telefonoWhatsapp!: string;

  @IsString() @MaxLength(200)
  direccion!: string;

  @IsString() @MaxLength(200)
  horario!: string;
}

