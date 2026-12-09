import {Attendee} from './types.js';
import {Result, Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions, ExternalExecutableRef} from '@stellar/stellar-sdk/contract';
import {Address} from '@stellar/stellar-sdk';

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export interface Client {
  admin(options?: MethodOptions): Promise<AssembledTransaction<Result<string, Error>>>;
  /**
   * Mantida da v1. Funciona antes e depois do `migrate()`.
   */
  total(options?: MethodOptions): Promise<AssembledTransaction<number>>;
  /**
   * Migração do estado global v1 -> v2. Só admin. Idempotente: a segunda chamada não grava nada.
   * Retorna a versão de schema resultante.
   */
  migrate(options?: MethodOptions): Promise<AssembledTransaction<Result<number, Error>>>;
  /**
   * Igual à v1: só admin, parâmetro `new_wasm_hash` (nome esperado pelo `ctg upgrade`).
   */
  upgrade(args: { new_wasm_hash: Uint8Array }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  version(options?: MethodOptions): Promise<AssembledTransaction<number>>;
  /**
   * Visão v2 do participante. Bloqueada até o `migrate()`.
   */
  attendee(args: { attendee: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<Attendee, Error>>>;
  /**
   * Registra um check-in (assinado pelo participante). Bloqueado até o `migrate()`.
   * Retorna os check-ins do participante após a chamada (mesma semântica da v1).
   */
  check_in(args: { attendee: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<Result<number, Error>>>;
  /**
   * Mantida da v1 (compatibilidade de interface). Funciona antes e depois do `migrate()`.
   */
  checkins(args: { attendee: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<number>>;
  /**
   * 1 enquanto o `migrate()` não rodou, 2 depois.
   */
  schema_version(options?: MethodOptions): Promise<AssembledTransaction<number>>;
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["AAAABAAAAAAAAAAAAAAABUVycm9yAAAAAAAAAgAAAAAAAAAOTm90SW5pdGlhbGl6ZWQAAAAAAAEAAABETyBXQVNNIHYyIGrDoSBlc3TDoSBhdGl2bywgbWFzIG8gYWRtaW4gYWluZGEgbsOjbyByb2RvdSBgbWlncmF0ZSgpYC4AAAALTm90TWlncmF0ZWQAAAAAAg==", "AAAAAQAAAAAAAAAAAAAABVN0YXRzAAAAAAAAAgAAAAAAAAAGc2NoZW1hAAAAAAAEAAAAAAAAAAV0b3RhbAAAAAAAAAQ=", "AAAAAgAAAAAAAAAAAAAAB0RhdGFLZXkAAAAABgAAAAAAAAAAAAAABUFkbWluAAAAAAAAAAAAAAAAAAAFVG90YWwAAAAAAAABAAAAAAAAAAhDaGVja2lucwAAAAEAAAATAAAAAAAAAAAAAAAFU3RhdHMAAAAAAAAAAAAAAAAAAA1TY2hlbWFWZXJzaW9uAAAAAAAAAQAAAAAAAAAKQXR0ZW5kZWVWMgAAAAAAAQAAABM=", "AAAAAQAAAAAAAAAAAAAACEF0dGVuZGVlAAAAAwAAAAAAAAAIY2hlY2tpbnMAAAAEAAAASkxlZGdlciBkbyDDumx0aW1vIGNoZWNrLWluIGZlaXRvIG5hIHYyICgwID0gZGFkbyBhaW5kYSBzw7Mgbm8gZm9ybWF0byB2MSkuAAAAAAALbGFzdF9sZWRnZXIAAAAABAAAAAAAAAAGcG9pbnRzAAAAAAAE", "AAAAAAAAAAAAAAAFYWRtaW4AAAAAAAAAAAAAAQAAA+kAAAATAAAAAw==", "AAAAAAAAADZNYW50aWRhIGRhIHYxLiBGdW5jaW9uYSBhbnRlcyBlIGRlcG9pcyBkbyBgbWlncmF0ZSgpYC4AAAAAAAV0b3RhbAAAAAAAAAAAAAABAAAABA==", "AAAAAAAAAIhNaWdyYcOnw6NvIGRvIGVzdGFkbyBnbG9iYWwgdjEgLT4gdjIuIFPDsyBhZG1pbi4gSWRlbXBvdGVudGU6IGEgc2VndW5kYSBjaGFtYWRhIG7Do28gZ3JhdmEgbmFkYS4KUmV0b3JuYSBhIHZlcnPDo28gZGUgc2NoZW1hIHJlc3VsdGFudGUuAAAAB21pZ3JhdGUAAAAAAAAAAAEAAAPpAAAABAAAAAM=", "AAAAAAAAAFZJZ3VhbCDDoCB2MTogc8OzIGFkbWluLCBwYXLDom1ldHJvIGBuZXdfd2FzbV9oYXNoYCAobm9tZSBlc3BlcmFkbyBwZWxvIGBjdGcgdXBncmFkZWApLgAAAAAAB3VwZ3JhZGUAAAAAAQAAAAAAAAANbmV3X3dhc21faGFzaAAAAAAAA+4AAAAgAAAAAQAAA+kAAAACAAAAAw==", "AAAAAAAAAAAAAAAHdmVyc2lvbgAAAAAAAAAAAQAAAAQ=", "AAAAAAAAADhWaXPDo28gdjIgZG8gcGFydGljaXBhbnRlLiBCbG9xdWVhZGEgYXTDqSBvIGBtaWdyYXRlKClgLgAAAAhhdHRlbmRlZQAAAAEAAAAAAAAACGF0dGVuZGVlAAAAEwAAAAEAAAPpAAAH0AAAAAhBdHRlbmRlZQAAAAM=", "AAAAAAAAAJ9SZWdpc3RyYSB1bSBjaGVjay1pbiAoYXNzaW5hZG8gcGVsbyBwYXJ0aWNpcGFudGUpLiBCbG9xdWVhZG8gYXTDqSBvIGBtaWdyYXRlKClgLgpSZXRvcm5hIG9zIGNoZWNrLWlucyBkbyBwYXJ0aWNpcGFudGUgYXDDs3MgYSBjaGFtYWRhIChtZXNtYSBzZW3Dom50aWNhIGRhIHYxKS4AAAAACGNoZWNrX2luAAAAAQAAAAAAAAAIYXR0ZW5kZWUAAAATAAAAAQAAA+kAAAAEAAAAAw==", "AAAAAAAAAFVNYW50aWRhIGRhIHYxIChjb21wYXRpYmlsaWRhZGUgZGUgaW50ZXJmYWNlKS4gRnVuY2lvbmEgYW50ZXMgZSBkZXBvaXMgZG8gYG1pZ3JhdGUoKWAuAAAAAAAACGNoZWNraW5zAAAAAQAAAAAAAAAIYXR0ZW5kZWUAAAATAAAAAQAAAAQ=", "AAAAAAAAAEtTw7Mgcm9kYSBlbSBkZXBsb3kgbm92by4gTnVtIHVwZ3JhZGUgaW4tcGxhY2UgbyBjb25zdHJ1dG9yIE7Dg08gw6kgY2hhbWFkby4AAAAADV9fY29uc3RydWN0b3IAAAAAAAABAAAAAAAAAAVhZG1pbgAAAAAAABMAAAAA", "AAAAAAAAAC4xIGVucXVhbnRvIG8gYG1pZ3JhdGUoKWAgbsOjbyByb2RvdSwgMiBkZXBvaXMuAAAAAAAOc2NoZW1hX3ZlcnNpb24AAAAAAAAAAAABAAAABA=="]),
      options
    );
  }

   static deploy<T = Client>(args: { admin: string | Address }, options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(args, options);
  }
  public readonly fromJson = {
    admin : this.txFromJson<Result<string, Error>>,  total : this.txFromJson<number>,  migrate : this.txFromJson<Result<number, Error>>,  upgrade : this.txFromJson<Result<null, Error>>,  version : this.txFromJson<number>,  attendee : this.txFromJson<Result<Attendee, Error>>,  check_in : this.txFromJson<Result<number, Error>>,  checkins : this.txFromJson<number>,  schema_version : this.txFromJson<number>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

}