

    /**
 * Error Enum: Error
 */
export const Error = {
  1 : { message: "NotInitialized" }
}

export interface Error {
  message: string;
}

/**
 * Union: DataKey
 */
 export type DataKey =
  { tag: "Admin"; values: void } |
  { tag: "Total"; values: void } |
  { tag: "Checkins"; values: readonly [string] };
    
    