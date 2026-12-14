import { describe, expect, it } from "vitest";
import {
  DEFAULT_ASSET_NAME,
  DEFAULT_CONTRACT_ADDRESS,
  DEFAULT_CONTRACT_NAME,
  resolveStacksConfig,
} from "../frontend/src/lib/stacksConfig.js";

describe("PSHT Stacks config resolution", () => {
  it("falls back to deployed testnet contract name when VITE_CONTRACT_NAME is empty", () => {
    const cfg = resolveStacksConfig({
      VITE_STACKS_NETWORK: "testnet",
      VITE_CONTRACT_ADDRESS: DEFAULT_CONTRACT_ADDRESS,
      VITE_CONTRACT_NAME: "",
      VITE_ASSET_NAME: "",
    });

    expect(cfg.contractAddress).toBe(DEFAULT_CONTRACT_ADDRESS);
    expect(cfg.contractName).toBe(DEFAULT_CONTRACT_NAME);
    expect(cfg.assetName).toBe(DEFAULT_ASSET_NAME);
    expect(cfg.contractId).toBe(`${DEFAULT_CONTRACT_ADDRESS}.${DEFAULT_CONTRACT_NAME}`);
  });

  it("splits contract address and name when combined with a dot", () => {
    const cfg = resolveStacksConfig({
      VITE_CONTRACT_ADDRESS: "ST1GRNKFECYPYT1ZEC1SE7JN6B0TP3FJDHRV9FH2N.simple-token-1",
      VITE_CONTRACT_NAME: "",
    });

    expect(cfg.contractAddress).toBe("ST1GRNKFECYPYT1ZEC1SE7JN6B0TP3FJDHRV9FH2N");
    expect(cfg.contractName).toBe("simple-token-1");
  });

  it("prefers explicit VITE_CONTRACT_NAME over dot suffix and defaults missing env", () => {
    const explicit = resolveStacksConfig({
      VITE_CONTRACT_ADDRESS: "ST1GRNKFECYPYT1ZEC1SE7JN6B0TP3FJDHRV9FH2N.ignored",
      VITE_CONTRACT_NAME: "PemudaSehat",
    });
    expect(explicit.contractName).toBe("PemudaSehat");

    const empty = resolveStacksConfig({});
    expect(empty.net).toBe("testnet");
    expect(empty.contractAddress).toBe(DEFAULT_CONTRACT_ADDRESS);
    expect(empty.contractName).toBe(DEFAULT_CONTRACT_NAME);
  });
});
