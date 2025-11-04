function createPromiseWithResolvers() {
    let resolve;
    let reject;
    const promise = new Promise((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
}
export class Debouncer extends EventTarget {
    queueLength = 0;
    timeout;
    running = false;
    queue = [];
    constructor({ queueLength = 1, timeout } = {}) {
        super();
        this.queueLength = queueLength;
        this.timeout = timeout;
    }
    isIdle() {
        return !this.running;
    }
    async waitForTurn(fn) {
        if (!this.running) {
            this.running = true;
            this.dispatchEvent(new MessageEvent('idlechange', {
                data: {
                    idle: false,
                },
            }));
            let result;
            let error;
            try {
                result = await fn();
            }
            catch (err) {
                error = err;
            }
            this.running = false;
            if (this.queue.length > 0) {
                const entry = this.queue.shift();
                void this.waitForTurn(async () => {
                    if (typeof this.timeout === 'number') {
                        await new Promise(resolve => setTimeout(resolve, this.timeout));
                    }
                    return await entry.call();
                });
            }
            else {
                this.dispatchEvent(new MessageEvent('idlechange', {
                    data: {
                        idle: true,
                    },
                }));
            }
            if (error === undefined) {
                // Non-null assertion: result is defined if no error occurred
                return result;
            }
            else {
                throw error;
            }
        }
        else {
            const { promise, resolve, reject } = createPromiseWithResolvers();
            const call = async () => {
                let result;
                let error;
                try {
                    result = await fn();
                }
                catch (err) {
                    error = err;
                }
                if (error === undefined) {
                    resolve(result);
                    return result;
                }
                else {
                    reject(error);
                    throw error;
                }
            };
            const entry = {
                call,
                resolve,
                reject,
            };
            this.queue.push(entry);
            while (this.queue.length > this.queueLength) {
                const dropped = this.queue.shift();
                // Resolve dropped entries without executing
                dropped.resolve(undefined);
            }
            const result = await promise;
            return result;
        }
    }
}
//# sourceMappingURL=debouncer-async.js.map