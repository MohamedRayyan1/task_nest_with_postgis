import { Module } from '@nestjs/common';
import { GovernoratesController } from './governorates.controller';
import { GovernoratesService } from './governorates.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports:[PrismaModule],
  controllers: [GovernoratesController],
  providers: [GovernoratesService]
})
export class GovernoratesModule {}
