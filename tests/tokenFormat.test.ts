import { describe, expect, it } from "vitest";
import {
  formatMicroUnits,
  isValidStacksAddress,
  parsePositiveUint,
} from "../frontend/src/lib/tokenFormat.js";

describe("PSHT token formatting & input helpers", () => {
  it("formats micro-units with BigInt precision", () => {
    expect(formatMicroUnits("0")).toBe("0");
    expect(formatMicroUnits("1000000")).toBe("1");
    expect(formatMicroUnits("1250000")).toBe("1.25");
    expect(formatMicroUnits("1000000000000000")).toBe("1,000,000,000");
    expect(formatMicroUnits("")).toBe("—");
    expect(formatMicroUnits(null)).toBe("—");
  });

  it("parses positive uint strings safely", () => {
    expect(parsePositiveUint("1")).toBe(1n);
    expect(parsePositiveUint("1000000")).toBe(1000000n);
    expect(parsePositiveUint("0")).toBeNull();
    expect(parsePositiveUint("-5")).toBeNull();
    expect(parsePositiveUint("1.5")).toBeNull();
    expect(parsePositiveUint("abc")).toBeNull();
  });

  it("validates Stacks principal format", () => {
    expect(isValidStacksAddress("ST1GRNKFECYPYT1ZEC1SE7JN6B0TP3FJDHRV9FH2N")).toBe(true);
    expect(isValidStacksAddress("SP3FBR2AGK5H9QBDH3EEN6DF8EK8JY7RX8QJ5SVTE")).toBe(true);
    expect(isValidStacksAddress("0x1234")).toBe(false);
    expect(isValidStacksAddress("")).toBe(false);
  });
});
