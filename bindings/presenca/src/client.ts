import {Result, Spec, AssembledTransaction, Client as ContractClient, ClientOptions as ContractClientOptions, MethodOptions, ExternalExecutableRef} from '@stellar/stellar-sdk/contract';
import {Address} from '@stellar/stellar-sdk';

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export interface Client {
  admin(options?: MethodOptions): Promise<AssembledTransaction<Result<string, Error>>>;
  total(options?: MethodOptions): Promise<AssembledTransaction<number>>;
  /**
   * Troca o WASM mantendo o mesmo contractId e o storage.
   * O nome do parâmetro precisa ser `new_wasm_hash`: é o que o `ctg upgrade` envia.
   */
  upgrade(args: { new_wasm_hash: Uint8Array }, options?: MethodOptions): Promise<AssembledTransaction<Result<null, Error>>>;
  version(options?: MethodOptions): Promise<AssembledTransaction<number>>;
  /**
   * Registra um check-in do participante. Exige a assinatura do próprio participante.
   * Retorna o número de check-ins dele depois desta chamada.
   */
  check_in(args: { attendee: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<number>>;
  checkins(args: { attendee: string | Address }, options?: MethodOptions): Promise<AssembledTransaction<number>>;
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- intentional: Client is both the typed interface and the ContractClient subclass that dispatches its methods via Proxy.
export class Client extends ContractClient {
  constructor(public readonly options: ContractClientOptions) {
    super(
      new Spec(["AAAABAAAAAAAAAAAAAAABUVycm9yAAAAAAAAAQAAAAAAAAAOTm90SW5pdGlhbGl6ZWQAAAAAAAE=", "AAAAAgAAAAAAAAAAAAAAB0RhdGFLZXkAAAAAAwAAAAAAAAAAAAAABUFkbWluAAAAAAAAAAAAAAAAAAAFVG90YWwAAAAAAAABAAAAAAAAAAhDaGVja2lucwAAAAEAAAAT", "AAAAAAAAAAAAAAAFYWRtaW4AAAAAAAAAAAAAAQAAA+kAAAATAAAAAw==", "AAAAAAAAAAAAAAAFdG90YWwAAAAAAAAAAAAAAQAAAAQ=", "AAAAAAAAAIdUcm9jYSBvIFdBU00gbWFudGVuZG8gbyBtZXNtbyBjb250cmFjdElkIGUgbyBzdG9yYWdlLgpPIG5vbWUgZG8gcGFyw6JtZXRybyBwcmVjaXNhIHNlciBgbmV3X3dhc21faGFzaGA6IMOpIG8gcXVlIG8gYGN0ZyB1cGdyYWRlYCBlbnZpYS4AAAAAB3VwZ3JhZGUAAAAAAQAAAAAAAAANbmV3X3dhc21faGFzaAAAAAAAA+4AAAAgAAAAAQAAA+kAAAACAAAAAw==", "AAAAAAAAAAAAAAAHdmVyc2lvbgAAAAAAAAAAAQAAAAQ=", "AAAAAAAAAIxSZWdpc3RyYSB1bSBjaGVjay1pbiBkbyBwYXJ0aWNpcGFudGUuIEV4aWdlIGEgYXNzaW5hdHVyYSBkbyBwcsOzcHJpbyBwYXJ0aWNpcGFudGUuClJldG9ybmEgbyBuw7ptZXJvIGRlIGNoZWNrLWlucyBkZWxlIGRlcG9pcyBkZXN0YSBjaGFtYWRhLgAAAAhjaGVja19pbgAAAAEAAAAAAAAACGF0dGVuZGVlAAAAEwAAAAEAAAAE", "AAAAAAAAAAAAAAAIY2hlY2tpbnMAAAABAAAAAAAAAAhhdHRlbmRlZQAAABMAAAABAAAABA==", "AAAAAAAAAExDaGFtYWRvIHVtYSDDum5pY2EgdmV6IG5vIGRlcGxveSAoYGRlcGxveUFyZ3MuYWRtaW5gIG5vIGNhYXRpbmdhLmNvbmZpZy50cykuAAAADV9fY29uc3RydWN0b3IAAAAAAAABAAAAAAAAAAVhZG1pbgAAAAAAABMAAAAA"]),
      options
    );
  }

   static deploy<T = Client>(args: { admin: string | Address }, options: MethodOptions & Omit<ContractClientOptions, 'contractId'> & { salt?: Uint8Array; address?: string; } & ({ wasmHash: Uint8Array | string; format?: "hex" | "base64"; externalRef?: never; } | { externalRef: ExternalExecutableRef; wasmHash?: never; format?: never; })): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(args, options);
  }
  public readonly fromJson = {
    admin : this.txFromJson<Result<string, Error>>,  total : this.txFromJson<number>,  upgrade : this.txFromJson<Result<null, Error>>,  version : this.txFromJson<number>,  check_in : this.txFromJson<number>,  checkins : this.txFromJson<number>
  };

  /** @deprecated Use fromJson instead. */
  public readonly fromJSON = this.fromJson;

}