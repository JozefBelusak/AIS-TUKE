import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { HousingOfficeService } from './housingoffice.service';
import { HousingOfficeController } from './housingoffice.controller';

@Module({
  imports: [PrismaModule],
  providers: [HousingOfficeService],
  controllers: [HousingOfficeController],
})
export class HousingOfficeModule {}

