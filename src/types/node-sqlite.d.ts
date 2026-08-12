declare module 'node:sqlite' {
  export class StatementSync {
    all<T = Record<string, unknown>>(params?: object): T[];
    get<T = Record<string, unknown>>(params?: object): T | undefined;
    run(params?: object): {
      changes: number;
      lastInsertRowid: number | bigint;
    };
  }

  export class DatabaseSync {
    constructor(path: string);
    close(): void;
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
  }
}
