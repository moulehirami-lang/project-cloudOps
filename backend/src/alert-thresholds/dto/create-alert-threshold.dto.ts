import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Comparator, MetricType, Severity } from '@prisma/client';
import { IsBoolean, IsEnum, IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';

export class CreateAlertThresholdDto {
  @ApiProperty({ enum: MetricType, example: MetricType.CPU })
  @IsEnum(MetricType)
  metricType!: MetricType;

  @ApiPropertyOptional({ enum: Comparator, example: Comparator.GT, description: 'GT : supérieur à, LT : inférieur à' })
  @IsOptional()
  @IsEnum(Comparator)
  comparator?: Comparator;

  @ApiProperty({ example: 85, description: 'Valeur du seuil en % (0-100)' })
  @IsNumber()
  @Min(0)
  @Max(100)
  value!: number;

  @ApiPropertyOptional({ enum: Severity, example: Severity.WARNING })
  @IsOptional()
  @IsEnum(Severity)
  severity?: Severity;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ example: 1, nullable: true, description: 'Serveur ciblé (null = seuil global, appliqué à tous les serveurs)' })
  @IsOptional()
  @IsInt()
  @Min(1)
  serverId?: number | null;
}
