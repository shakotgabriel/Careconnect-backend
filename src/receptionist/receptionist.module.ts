import { Module } from '@nestjs/common';
import { ReceptionistController } from './receptionist.controller';

@Module({
  controllers: [ReceptionistController]
})
export class ReceptionistModule {}
