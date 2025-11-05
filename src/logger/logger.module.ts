import { Module, Global } from '@nestjs/common';
import pino from 'pino';

@Global()
@Module({
  providers: [
    {
      provide: 'LOGGER',
      useValue: pino({ level: process.env.LOG_LEVEL || 'info' }),
    },
  ],
  exports: ['LOGGER'],
})
export class LoggerModule {}
