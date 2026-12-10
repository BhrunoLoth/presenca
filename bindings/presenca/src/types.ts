

    /**
 * Error Enum: Error
 */
export const Error = {
  1 : { message: "NotInitialized" },
  /**
   * O WASM v2 já está ativo, mas o admin ainda não rodou `migrate()`.
   */
  2 : { message: "NotMigrated" }
}

export interface Error {
  message: string;
}

/**
 * Struct: Stats
 */
export interface Stats {
  schema: number;
  total: number;
}

/**
 * Union: DataKey
 */
 export type DataKey =
  { tag: "Admin"; values: void } |
  { tag: "Total"; values: void } |
  { tag: "Checkins"; values: readonly [string] } |
  { tag: "Stats"; values: void } |
  { tag: "SchemaVersion"; values: void } |
  { tag: "AttendeeV2"; values: readonly [string] };

/**
 * Struct: Attendee
 */
export interface Attendee {
  checkins: number;
  /**
   * Ledger do último check-in feito na v2 (0 = dado ainda só no formato v1).
   */
  last_ledger: number;
  points: number;
}

/**
 * Resultado do `reconcile`: quanto foi somado ao participante e ao total global.
 */
export interface Reconciled {
  attendee_added: number;
  total_added: number;
}
    