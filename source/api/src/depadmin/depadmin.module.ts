import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { DepAdminService } from './depadmin.service';
import { DepAdminController } from './depadmin.controller';

@Module({
  imports: [PrismaModule],
  providers: [DepAdminService],
  controllers: [DepAdminController],
})
export class DepAdminModule {}

