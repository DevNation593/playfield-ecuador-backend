import { Module, Global } from '@nestjs/common';
import * as client from 'prom-client';

@Global()
@Module({
  providers: [
    {
      provide: 'METRICS_REGISTRY',
      useValue: client.register,
    },
  ],
  exports: ['METRICS_REGISTRY'],
})
export class MetricsModule {}
