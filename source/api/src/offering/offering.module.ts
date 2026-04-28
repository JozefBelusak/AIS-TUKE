// api/src/offering/offering.module.ts
import { Module } from '@nestjs/common';
import { OfferingController } from './offering.controller';
import { OfferingService } from './offering.service';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [OfferingController],
  providers: [OfferingService, PrismaService],
  exports: [OfferingService],
})
export class OfferingModule {}
