import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { HousingService } from './housing.service';
import { HousingController } from './housing.controller';

@Module({
  imports: [PrismaModule],
  providers: [HousingService],
  controllers: [HousingController],
})
export class HousingModule {}

