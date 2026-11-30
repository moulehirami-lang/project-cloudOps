import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { Period, PERIODS } from '../utils/period';

export class PeriodQueryDto {
  @ApiPropertyOptional({ enum: PERIODS, default: '24h', description: "Période d'analyse" })
  @IsOptional()
  @IsIn(PERIODS)
  period: Period = '24h';
}
