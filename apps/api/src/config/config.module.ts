import { Global, Module } from '@nestjs/common';
import { parseConfig } from './env.schema';

/** Token de inyección de la configuración validada (AppConfig). */
export const APP_CONFIG = Symbol('APP_CONFIG');

@Global()
@Module({
  providers: [{ provide: APP_CONFIG, useFactory: () => parseConfig(process.env) }],
  exports: [APP_CONFIG]
})
export class AppConfigModule {}
