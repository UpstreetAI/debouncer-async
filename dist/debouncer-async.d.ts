export type DebouncerOptions = {
    queueLength?: number;
    timeout?: number;
};
type Resolver<T> = (value: T | PromiseLike<T>) => void;
type Entry<T = unknown> = {
    call: () => Promise<T>;
    resolve: Resolver<T>;
    reject: (reason?: unknown) => void;
};
export declare class Debouncer extends EventTarget {
    queueLength: number;
    timeout: number | undefined;
    running: boolean;
    queue: Entry<any>[];
    constructor({ queueLength, timeout }?: DebouncerOptions);
    isIdle(): boolean;
    waitForTurn<T>(fn: () => Promise<T> | T): Promise<T>;
}
export {};
//# sourceMappingURL=debouncer-async.d.ts.map