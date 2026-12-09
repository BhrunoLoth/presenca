import "./caatinga-polyfills.js";
export { Client } from "./client.js";

export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CCADVQ6I3FHFKXJJCSI3JUIVHMTCY4CRK6WN2Y3OQKQTGFXCB2BDOTGU",
  },
} as const;