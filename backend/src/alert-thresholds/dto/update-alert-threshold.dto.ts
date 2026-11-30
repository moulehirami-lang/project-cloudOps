import { PartialType } from '@nestjs/swagger';
import { CreateAlertThresholdDto } from './create-alert-threshold.dto';

export class UpdateAlertThresholdDto extends PartialType(CreateAlertThresholdDto) {}
