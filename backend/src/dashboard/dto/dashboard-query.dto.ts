import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';
import { PeriodQueryDto } from '../../common/dto/period-query.dto';

export class DashboardQueryDto extends PeriodQueryDto {
  @ApiPropertyOptional({ example: 1, description: 'Limiter aux ressources de ce projet' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  projectId?: number;

  @ApiPropertyOptional({ example: 'AWS', description: 'Limiter aux serveurs de ce fournisseur' })
  @IsOptional()
  @IsString()
  provider?: string;
}
