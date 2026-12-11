import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import {
  LANDING_MEDIA_ALT_MAX,
  LANDING_MEDIA_AREAS,
  LANDING_MEDIA_CAPTION_MAX,
  LANDING_MEDIA_PATH_MAX,
  type LandingMediaArea
} from '@sgl-unsch/contracts';

/**
 * Campos de texto que acompañan al archivo (multipart) al agregar una imagen a una colección.
 * Las reglas que dependen de la colección (pie y área obligatorios, ruta permitida) las aplica el servicio.
 */
export class CreateLandingMediaItemBodyDto {
  @ApiProperty({ maxLength: LANDING_MEDIA_ALT_MAX, description: 'Texto alternativo para accesibilidad' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(LANDING_MEDIA_ALT_MAX)
  alt!: string;

  @ApiPropertyOptional({ maxLength: LANDING_MEDIA_CAPTION_MAX, description: 'Pie de imagen visible bajo la captura' })
  @IsOptional()
  @IsString()
  @MaxLength(LANDING_MEDIA_CAPTION_MAX)
  pie?: string;

  @ApiPropertyOptional({ enum: LANDING_MEDIA_AREAS })
  @IsOptional()
  @IsIn(LANDING_MEDIA_AREAS)
  area?: LandingMediaArea;

  @ApiPropertyOptional({ maxLength: LANDING_MEDIA_PATH_MAX, description: 'Ruta simulada en la barra de la laptop' })
  @IsOptional()
  @IsString()
  @MaxLength(LANDING_MEDIA_PATH_MAX)
  ruta?: string;
}

/** Edición parcial de los textos de una imagen. Un `pie` o `ruta` vacío los borra (si la colección no los exige). */
export class UpdateLandingMediaItemBodyDto {
  @ApiPropertyOptional({ maxLength: LANDING_MEDIA_ALT_MAX })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(LANDING_MEDIA_ALT_MAX)
  alt?: string;

  @ApiPropertyOptional({ maxLength: LANDING_MEDIA_CAPTION_MAX })
  @IsOptional()
  @IsString()
  @MaxLength(LANDING_MEDIA_CAPTION_MAX)
  pie?: string;

  @ApiPropertyOptional({ enum: LANDING_MEDIA_AREAS })
  @IsOptional()
  @IsIn(LANDING_MEDIA_AREAS)
  area?: LandingMediaArea;

  @ApiPropertyOptional({ maxLength: LANDING_MEDIA_PATH_MAX })
  @IsOptional()
  @IsString()
  @MaxLength(LANDING_MEDIA_PATH_MAX)
  ruta?: string;
}

export class ReorderLandingMediaItemsBodyDto {
  @ApiProperty({ type: [String], description: 'Todos los ids de la colección, en el orden nuevo' })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(32)
  @IsString({ each: true })
  ids!: string[];
}
