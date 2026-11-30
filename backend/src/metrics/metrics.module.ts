import { Module } from '@nestjs/common';
import { AlertsModule } from '../alerts/alerts.module';
import { MetricsController } from './metrics.controller';
import { MetricsService } from './metrics.service';
import { MetricsSimulatorService } from './simulation/metrics-simulator.service';

@Module({
  imports: [AlertsModule], // évaluation des seuils à chaque nouvelle mesure
  controllers: [MetricsController],
  providers: [MetricsService, MetricsSimulatorService],
  exports: [MetricsService],
})
export class MetricsModule {}
