import { INestApplication, Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    // pri vypínaní aplikácie korektne uzavrie DB spojenie
    await this.$disconnect();
  }

  /**
   * Voliteľné: ak chceš, aby sa Nest korektne vypol aj pri 'beforeExit' evente Node procesu.
   * Nevolá Prisma .$on (ktoré ti typovo zlyhá), ale natívny process hook.
   */
  async enableShutdownHooks(app: INestApplication) {
    process.on('beforeExit', async () => {
      await app.close();
    });
  }
}
