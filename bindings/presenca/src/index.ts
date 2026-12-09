import "./caatinga-polyfills.js";
export { Client } from "./client.js";
export * from "./types.js";

export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CDVXCSQIHXKE4LPGJLZJBAJVPRWUK2JQARIXTK4NSP7IRMG2Y5LKZKVX",
  },
} as const;