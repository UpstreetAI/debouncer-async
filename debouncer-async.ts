export type DebouncerOptions = {
  queueLength?: number;
  timeout?: number;
};

type Resolver<T> = (value: T | PromiseLike<T>) => void;

function createPromiseWithResolvers<T>() {
  let resolve!: Resolver<T>;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res as Resolver<T>;
    reject = rej as (reason?: unknown) => void;
  });
  return { promise, resolve, reject };
}

type Entry<T = unknown> = {
  call: () => Promise<T>;
  resolve: Resolver<T>;
  reject: (reason?: unknown) => void;
};

export class Debouncer extends EventTarget {
  queueLength: number = 0;
  timeout: number | undefined;
  running: boolean = false;
  queue: Entry<any>[] = [];

  constructor({ queueLength = 1, timeout }: DebouncerOptions = {}) {
    super();
    this.queueLength = queueLength;
    this.timeout = timeout;
  }

  isIdle(): boolean {
    return !this.running;
  }

  async waitForTurn<T>(fn: () => Promise<T> | T): Promise<T> {
    if (!this.running) {
      this.running = true;
      this.dispatchEvent(
        new MessageEvent('idlechange', {
          data: {
            idle: false,
          },
        }),
      );

      let result: T | undefined;
      let error: unknown;
      try {
        result = await fn();
      } catch (err) {
        error = err;
      }

      this.running = false;
      if (this.queue.length > 0) {
        const entry = this.queue.shift()!;
        void this.waitForTurn(async () => {
          if (typeof this.timeout === 'number') {
            await new Promise(resolve => setTimeout(resolve, this.timeout));
          }
          return await entry.call();
        });
      } else {
        this.dispatchEvent(
          new MessageEvent('idlechange', {
            data: {
              idle: true,
            },
          }),
        );
      }

      if (error === undefined) {
        // Non-null assertion: result is defined if no error occurred
        return result as T;
      } else {
        throw error;
      }
    } else {
      const { promise, resolve, reject } = createPromiseWithResolvers<T>();
      const call = async (): Promise<T> => {
        let result: T | undefined;
        let error: unknown;
        try {
          result = await fn();
        } catch (err) {
          error = err;
        }

        if (error === undefined) {
          resolve(result as T);
          return result as T;
        } else {
          reject(error);
          throw error;
        }
      };
      const entry: Entry<T> = {
        call,
        resolve,
        reject,
      };
      this.queue.push(entry);
      while (this.queue.length > this.queueLength) {
        const dropped = this.queue.shift()!;
        // Resolve dropped entries without executing
        (dropped.resolve as Resolver<unknown>)(undefined);
      }
      const result = await promise;
      return result;
    }
  }
}


