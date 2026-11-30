import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { PeriodQueryDto } from '../../common/dto/period-query.dto';

/** Filtres communs : serveur + période */
export class MetricsFilterDto extends PeriodQueryDto {
  @ApiPropertyOptional({ example: 1, description: 'Limiter à un serveur (sinon tous les serveurs)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  serverId?: number;
}

/** Liste brute des mesures, les plus récentes en premier */
export class MetricsQueryDto extends MetricsFilterDto {
  @ApiPropertyOptional({ example: 100, default: 100, description: 'Nombre maximum de mesures (max 1000)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  limit: number = 100;
}

export class SimulateQueryDto {
  @ApiPropertyOptional({ example: 1, description: 'Serveur ciblé (sinon tous les serveurs non en maintenance)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  serverId?: number;
}
