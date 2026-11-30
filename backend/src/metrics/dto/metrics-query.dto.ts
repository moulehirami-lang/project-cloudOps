import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { PeriodQueryDto } from '../../common/dto/period-query.dto';
import { Period, PERIODS } from '../../common/utils/period';

/** Filtres communs (historique / disponibilité) : serveur + période */
export class MetricsFilterDto extends PeriodQueryDto {
  @ApiPropertyOptional({ example: 1, description: 'Limiter à un serveur (sinon tous les serveurs)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  serverId?: number;
}

/** Liste paginée des mesures, les plus récentes en premier */
export class MetricsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 1, description: 'Filtrer par ID de serveur' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  serverId?: number;

  @ApiPropertyOptional({ enum: PERIODS, description: 'Période glissante (ignorée si from/to sont fournis)' })
  @IsOptional()
  @IsIn(PERIODS)
  period?: Period;

  @ApiPropertyOptional({
    example: '2026-01-01T00:00:00.000Z',
    description: 'Date de début de période (ISO 8601)',
  })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({
    example: '2026-12-31T23:59:59.999Z',
    description: 'Date de fin de période (ISO 8601)',
  })
  @IsOptional()
  @IsDateString()
  to?: string;
}

export class SimulateQueryDto {
  @ApiPropertyOptional({ example: 1, description: 'Serveur ciblé (sinon tous les serveurs non en maintenance)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  serverId?: number;
}
