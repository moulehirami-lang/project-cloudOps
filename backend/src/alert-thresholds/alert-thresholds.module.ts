import { Module } from '@nestjs/common';
import { AlertThresholdsController } from './alert-thresholds.controller';
import { AlertThresholdsService } from './alert-thresholds.service';

@Module({
  controllers: [AlertThresholdsController],
  providers: [AlertThresholdsService],
  exports: [AlertThresholdsService],
})
export class AlertThresholdsModule {}
