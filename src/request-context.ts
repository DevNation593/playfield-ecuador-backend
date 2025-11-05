import { AsyncLocalStorage } from 'async_hooks';

type Context = { tenantId?: string; userId?: string };

const asyncLocalStorage = new AsyncLocalStorage<Context>();

export const RequestContext = {
  run: (ctx: Context, fn: (...args: any[]) => any) => asyncLocalStorage.run(ctx, fn),
  get: () => asyncLocalStorage.getStore(),
};
