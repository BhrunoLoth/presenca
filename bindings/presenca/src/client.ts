import {Attendee, Reconciled} from './types.js';
import {Result, Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions} from '@stellar/stellar-sdk/contract';
import {Address} from '@stellar/stellar-sdk';
import { Buffer } from 'buffer';

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export interface Client {
  admin(options?: MethodOptions): Promise<AssembledTransaction<Result<string, Error>>>;
  /**
   * Mantida da v1. Funciona antes e depois do `migrate()`.
   */
  total(options?: MethodOptions): Promise<AssembledTransaction<number>>;
  /**
   * Migração do estado global v1 -> v2. Só admin. Idempotente: a segunda chamada não grava nada.
   * Retorna a versão de schema resultante (2, ou 3 se o `finalize()` já rodou).
   */
  migrate(options?: MethodOptions): Promise<AssembledTransaction<Result<number, Error>>>;
  /**
   * Igual à v1: só admin, parâmetro `new_wasm_hash` (nome esperado pelo `ctg upgrade`).
   */
  upgrade({ new_wasm_hash }: { new_wasm_hash: Buffer }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  version(options?: MethodOptions): Promise<AssembledTransaction<number>>;
  /**
   * Visão v2 do participante. Bloqueada até o `migrate()`.
   */
  attendee({ attendee }: { attendee: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<Attendee, Error>>>;
  /**
   * Registra um check-in (assinado pelo participante). Bloqueado até o `migrate()`.
   * Retorna os check-ins do participante após a chamada (mesma semântica da v1).
   */
  check_in({ attendee }: { attendee: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<number, Error>>>;
  /**
   * Mantida da v1 (compatibilidade de interface). Funciona antes e depois do `migrate()`.
   */
  checkins({ attendee }: { attendee: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<number>>;
  /**
   * Ponto sem volta da migração (schema 3). Só admin, exige `migrate()` antes. Idempotente.
   * Reconcilia o total, apaga a `Total` v1 e desliga a escrita dupla. Retorna o schema (3).
   */
  finalize(options?: MethodOptions): Promise<AssembledTransaction<Result<number, Error>>>;
  /**
   * Corrige o participante e o total global depois de um rollback para a v1 (RUNBOOK cenário C).
   * Só admin. Idempotente: se não há diferença, não grava nada.
   * - Participante: se a chave v1 tem mais check-ins que a v2, a diferença entra na v2 (com pontos).
   * - Total: `Stats.total` passa a ser o maior entre ele e a `Total` v1.
   */
  reconcile({ attendee }: { attendee: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<Reconciled, Error>>>;
  /**
   * 1 enquanto o `migrate()` não rodou, 2 depois, 3 depois do `finalize()`.
   */
  schema_version(options?: MethodOptions): Promise<AssembledTransaction<number>>;
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["AAAABAAAAAAAAAAAAAAABUVycm9yAAAAAAAAAgAAAAAAAAAOTm90SW5pdGlhbGl6ZWQAAAAAAAEAAABETyBXQVNNIHYyIGrDoSBlc3TDoSBhdGl2bywgbWFzIG8gYWRtaW4gYWluZGEgbsOjbyByb2RvdSBgbWlncmF0ZSgpYC4AAAALTm90TWlncmF0ZWQAAAAAAg==", "AAAAAQAAAAAAAAAAAAAABVN0YXRzAAAAAAAAAgAAAAAAAAAGc2NoZW1hAAAAAAAEAAAAAAAAAAV0b3RhbAAAAAAAAAQ=", "AAAAAgAAAAAAAAAAAAAAB0RhdGFLZXkAAAAABgAAAAAAAAAAAAAABUFkbWluAAAAAAAAAAAAAAAAAAAFVG90YWwAAAAAAAABAAAAAAAAAAhDaGVja2lucwAAAAEAAAATAAAAAAAAAAAAAAAFU3RhdHMAAAAAAAAAAAAAAAAAAA1TY2hlbWFWZXJzaW9uAAAAAAAAAQAAAAAAAAAKQXR0ZW5kZWVWMgAAAAAAAQAAABM=", "AAAAAQAAAAAAAAAAAAAACEF0dGVuZGVlAAAAAwAAAAAAAAAIY2hlY2tpbnMAAAAEAAAASkxlZGdlciBkbyDDumx0aW1vIGNoZWNrLWluIGZlaXRvIG5hIHYyICgwID0gZGFkbyBhaW5kYSBzw7Mgbm8gZm9ybWF0byB2MSkuAAAAAAALbGFzdF9sZWRnZXIAAAAABAAAAAAAAAAGcG9pbnRzAAAAAAAE", "AAAAAQAAAE5SZXN1bHRhZG8gZG8gYHJlY29uY2lsZWA6IHF1YW50byBmb2kgc29tYWRvIGFvIHBhcnRpY2lwYW50ZSBlIGFvIHRvdGFsIGdsb2JhbC4AAAAAAAAAAAAKUmVjb25jaWxlZAAAAAAAAgAAAAAAAAAOYXR0ZW5kZWVfYWRkZWQAAAAAAAQAAAAAAAAAC3RvdGFsX2FkZGVkAAAAAAQ=", "AAAAAAAAAAAAAAAFYWRtaW4AAAAAAAAAAAAAAQAAA+kAAAATAAAAAw==", "AAAAAAAAADZNYW50aWRhIGRhIHYxLiBGdW5jaW9uYSBhbnRlcyBlIGRlcG9pcyBkbyBgbWlncmF0ZSgpYC4AAAAAAAV0b3RhbAAAAAAAAAAAAAABAAAABA==", "AAAAAAAAAK5NaWdyYcOnw6NvIGRvIGVzdGFkbyBnbG9iYWwgdjEgLT4gdjIuIFPDsyBhZG1pbi4gSWRlbXBvdGVudGU6IGEgc2VndW5kYSBjaGFtYWRhIG7Do28gZ3JhdmEgbmFkYS4KUmV0b3JuYSBhIHZlcnPDo28gZGUgc2NoZW1hIHJlc3VsdGFudGUgKDIsIG91IDMgc2UgbyBgZmluYWxpemUoKWAgasOhIHJvZG91KS4AAAAAAAdtaWdyYXRlAAAAAAAAAAABAAAD6QAAAAQAAAAD", "AAAAAAAAAFZJZ3VhbCDDoCB2MTogc8OzIGFkbWluLCBwYXLDom1ldHJvIGBuZXdfd2FzbV9oYXNoYCAobm9tZSBlc3BlcmFkbyBwZWxvIGBjdGcgdXBncmFkZWApLgAAAAAAB3VwZ3JhZGUAAAAAAQAAAAAAAAANbmV3X3dhc21faGFzaAAAAAAAA+4AAAAgAAAAAQAAA+kAAAACAAAAAw==", "AAAAAAAAAAAAAAAHdmVyc2lvbgAAAAAAAAAAAQAAAAQ=", "AAAAAAAAADhWaXPDo28gdjIgZG8gcGFydGljaXBhbnRlLiBCbG9xdWVhZGEgYXTDqSBvIGBtaWdyYXRlKClgLgAAAAhhdHRlbmRlZQAAAAEAAAAAAAAACGF0dGVuZGVlAAAAEwAAAAEAAAPpAAAH0AAAAAhBdHRlbmRlZQAAAAM=", "AAAAAAAAAJ9SZWdpc3RyYSB1bSBjaGVjay1pbiAoYXNzaW5hZG8gcGVsbyBwYXJ0aWNpcGFudGUpLiBCbG9xdWVhZG8gYXTDqSBvIGBtaWdyYXRlKClgLgpSZXRvcm5hIG9zIGNoZWNrLWlucyBkbyBwYXJ0aWNpcGFudGUgYXDDs3MgYSBjaGFtYWRhIChtZXNtYSBzZW3Dom50aWNhIGRhIHYxKS4AAAAACGNoZWNrX2luAAAAAQAAAAAAAAAIYXR0ZW5kZWUAAAATAAAAAQAAA+kAAAAEAAAAAw==", "AAAAAAAAAFVNYW50aWRhIGRhIHYxIChjb21wYXRpYmlsaWRhZGUgZGUgaW50ZXJmYWNlKS4gRnVuY2lvbmEgYW50ZXMgZSBkZXBvaXMgZG8gYG1pZ3JhdGUoKWAuAAAAAAAACGNoZWNraW5zAAAAAQAAAAAAAAAIYXR0ZW5kZWUAAAATAAAAAQAAAAQ=", "AAAAAAAAALJQb250byBzZW0gdm9sdGEgZGEgbWlncmHDp8OjbyAoc2NoZW1hIDMpLiBTw7MgYWRtaW4sIGV4aWdlIGBtaWdyYXRlKClgIGFudGVzLiBJZGVtcG90ZW50ZS4KUmVjb25jaWxpYSBvIHRvdGFsLCBhcGFnYSBhIGBUb3RhbGAgdjEgZSBkZXNsaWdhIGEgZXNjcml0YSBkdXBsYS4gUmV0b3JuYSBvIHNjaGVtYSAoMykuAAAAAAAIZmluYWxpemUAAAAAAAAAAQAAA+kAAAAEAAAAAw==", "AAAAAAAAAUVDb3JyaWdlIG8gcGFydGljaXBhbnRlIGUgbyB0b3RhbCBnbG9iYWwgZGVwb2lzIGRlIHVtIHJvbGxiYWNrIHBhcmEgYSB2MSAoUlVOQk9PSyBjZW7DoXJpbyBDKS4KU8OzIGFkbWluLiBJZGVtcG90ZW50ZTogc2UgbsOjbyBow6EgZGlmZXJlbsOnYSwgbsOjbyBncmF2YSBuYWRhLgotIFBhcnRpY2lwYW50ZTogc2UgYSBjaGF2ZSB2MSB0ZW0gbWFpcyBjaGVjay1pbnMgcXVlIGEgdjIsIGEgZGlmZXJlbsOnYSBlbnRyYSBuYSB2MiAoY29tIHBvbnRvcykuCi0gVG90YWw6IGBTdGF0cy50b3RhbGAgcGFzc2EgYSBzZXIgbyBtYWlvciBlbnRyZSBlbGUgZSBhIGBUb3RhbGAgdjEuAAAAAAAACXJlY29uY2lsZQAAAAAAAAEAAAAAAAAACGF0dGVuZGVlAAAAEwAAAAEAAAPpAAAH0AAAAApSZWNvbmNpbGVkAAAAAAAD", "AAAAAAAAAEtTw7Mgcm9kYSBlbSBkZXBsb3kgbm92by4gTnVtIHVwZ3JhZGUgaW4tcGxhY2UgbyBjb25zdHJ1dG9yIE7Dg08gw6kgY2hhbWFkby4AAAAADV9fY29uc3RydWN0b3IAAAAAAAABAAAAAAAAAAVhZG1pbgAAAAAAABMAAAAA", "AAAAAAAAAEgxIGVucXVhbnRvIG8gYG1pZ3JhdGUoKWAgbsOjbyByb2RvdSwgMiBkZXBvaXMsIDMgZGVwb2lzIGRvIGBmaW5hbGl6ZSgpYC4AAAAOc2NoZW1hX3ZlcnNpb24AAAAAAAAAAAABAAAABA=="]),
      options
    );
  }

   static deploy<T = Client>({ admin }: { admin: string | Address }, options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { wasmHash: Buffer | string; salt?: Buffer | Uint8Array; format?: "hex" | "base64"; address?: string; }): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy({ admin }, options);
  }
  public readonly fromJSON = {
    admin : this.txFromJSON<Result<string, Error>>,  total : this.txFromJSON<number>,  migrate : this.txFromJSON<Result<number, Error>>,  upgrade : this.txFromJSON<Result<null, Error>>,  version : this.txFromJSON<number>,  attendee : this.txFromJSON<Result<Attendee, Error>>,  check_in : this.txFromJSON<Result<number, Error>>,  checkins : this.txFromJSON<number>,  finalize : this.txFromJSON<Result<number, Error>>,  reconcile : this.txFromJSON<Result<Reconciled, Error>>,  schema_version : this.txFromJSON<number>
  };
}