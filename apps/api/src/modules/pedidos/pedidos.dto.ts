import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

export class OrderLineInputDto {
  @IsString() @MinLength(1) @MaxLength(30)
  productoId!: string;

  @Type(() => Number) @IsInt() @Min(1) @Max(50)
  cantidad!: number;
}

export class CreateOrderDto {
  @IsString() @MinLength(2) @MaxLength(160)
  nombre!: string;

  @IsString() @Matches(/^(\+?51)?\d{9}$/)
  telefono!: string;

  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => OrderLineInputDto)
  lineas!: OrderLineInputDto[];
}
