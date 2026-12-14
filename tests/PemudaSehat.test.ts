import { Cl } from "@stacks/transactions";
import { describe, expect, it } from "vitest";

const accounts = simnet.getAccounts();
const deployer = accounts.get("deployer")!;
const wallet1 = accounts.get("wallet_1")!;
const wallet2 = accounts.get("wallet_2")!;

const CONTRACT = "simple-token-1";
const MAX_SUPPLY = 1_000_000_000_000_000n;

describe("PemudaSehat (PSHT) SIP-010 Token Contract", () => {
  it("returns SIP-010 metadata views", () => {
    const name = simnet.callReadOnlyFn(CONTRACT, "get-name", [], deployer);
    expect(name.result).toBeOk(Cl.stringAscii("PemudaSehat Token"));

    const symbol = simnet.callReadOnlyFn(CONTRACT, "get-symbol", [], deployer);
    expect(symbol.result).toBeOk(Cl.stringAscii("PSHT"));

    const decimals = simnet.callReadOnlyFn(CONTRACT, "get-decimals", [], deployer);
    expect(decimals.result).toBeOk(Cl.uint(6));

    const supply = simnet.callReadOnlyFn(CONTRACT, "get-total-supply", [], deployer);
    expect(supply.result).toBeOk(Cl.uint(0));

    const uri = simnet.callReadOnlyFn(CONTRACT, "get-token-uri", [], deployer);
    expect(uri.result).toBeOk(
      Cl.some(
        Cl.stringUtf8(
          "https://raw.githubusercontent.com/rapiip/PemudaSehat-Token/main/token-management-system/frontend/public/token.json",
        ),
      ),
    );
  });

  it("allows owner and authorized minters to mint, while enforcing MAX-SUPPLY", () => {
    const unauthorizedMint = simnet.callPublicFn(
      CONTRACT,
      "mint",
      [Cl.uint(1_000_000), Cl.principal(wallet1)],
      wallet1,
    );
    expect(unauthorizedMint.result).toBeErr(Cl.uint(101));

    const ownerMint = simnet.callPublicFn(
      CONTRACT,
      "mint",
      [Cl.uint(5_000_000), Cl.principal(wallet1)],
      deployer,
    );
    expect(ownerMint.result).toBeOk(Cl.bool(true));

    const authorizeMinter = simnet.callPublicFn(
      CONTRACT,
      "set-minter",
      [Cl.principal(wallet1), Cl.bool(true)],
      deployer,
    );
    expect(authorizeMinter.result).toBeOk(Cl.bool(true));

    const isMinter = simnet.callReadOnlyFn(
      CONTRACT,
      "is-minter",
      [Cl.principal(wallet1)],
      deployer,
    );
    expect(isMinter.result).toBeBool(true);

    const minterMint = simnet.callPublicFn(
      CONTRACT,
      "mint",
      [Cl.uint(2_000_000), Cl.principal(wallet2)],
      wallet1,
    );
    expect(minterMint.result).toBeOk(Cl.bool(true));

    const zeroMint = simnet.callPublicFn(
      CONTRACT,
      "mint",
      [Cl.uint(0), Cl.principal(wallet1)],
      deployer,
    );
    expect(zeroMint.result).toBeErr(Cl.uint(103));

    const exceedMax = simnet.callPublicFn(
      CONTRACT,
      "mint",
      [Cl.uint(MAX_SUPPLY), Cl.principal(wallet2)],
      deployer,
    );
    expect(exceedMax.result).toBeErr(Cl.uint(105));
  });

  it("transfers tokens with optional memo event and validates sender/amount", () => {
    simnet.callPublicFn(
      CONTRACT,
      "mint",
      [Cl.uint(10_000_000), Cl.principal(wallet1)],
      deployer,
    );

    const memoBytes = Cl.bufferFromAscii("beasiswa-psht");
    const transferRes = simnet.callPublicFn(
      CONTRACT,
      "transfer",
      [
        Cl.uint(4_000_000),
        Cl.principal(wallet1),
        Cl.principal(wallet2),
        Cl.some(memoBytes),
      ],
      wallet1,
    );
    expect(transferRes.result).toBeOk(Cl.bool(true));
    expect(transferRes.events.some((e) => e.event === "print_event")).toBe(true);

    const bal1 = simnet.callReadOnlyFn(
      CONTRACT,
      "get-balance",
      [Cl.principal(wallet1)],
      deployer,
    );
    expect(bal1.result).toBeOk(Cl.uint(6_000_000));

    const bal2 = simnet.callReadOnlyFn(
      CONTRACT,
      "get-balance",
      [Cl.principal(wallet2)],
      deployer,
    );
    expect(bal2.result).toBeOk(Cl.uint(4_000_000));

    const spoofedTransfer = simnet.callPublicFn(
      CONTRACT,
      "transfer",
      [Cl.uint(1_000_000), Cl.principal(wallet1), Cl.principal(wallet2), Cl.none()],
      wallet2,
    );
    expect(spoofedTransfer.result).toBeErr(Cl.uint(102));

    const zeroTransfer = simnet.callPublicFn(
      CONTRACT,
      "transfer",
      [Cl.uint(0), Cl.principal(wallet1), Cl.principal(wallet2), Cl.none()],
      wallet1,
    );
    expect(zeroTransfer.result).toBeErr(Cl.uint(103));
  });

  it("supports two-step ownership transfer (propose-owner / accept-owner)", () => {
    const unauthorizedPropose = simnet.callPublicFn(
      CONTRACT,
      "propose-owner",
      [Cl.principal(wallet1)],
      wallet1,
    );
    expect(unauthorizedPropose.result).toBeErr(Cl.uint(100));

    const proposeRes = simnet.callPublicFn(
      CONTRACT,
      "propose-owner",
      [Cl.principal(wallet1)],
      deployer,
    );
    expect(proposeRes.result).toBeOk(Cl.bool(true));

    const wrongAcceptor = simnet.callPublicFn(CONTRACT, "accept-owner", [], wallet2);
    expect(wrongAcceptor.result).toBeErr(Cl.uint(104));

    const acceptRes = simnet.callPublicFn(CONTRACT, "accept-owner", [], wallet1);
    expect(acceptRes.result).toBeOk(Cl.bool(true));

    const oldOwnerBlocked = simnet.callPublicFn(
      CONTRACT,
      "set-minter",
      [Cl.principal(wallet2), Cl.bool(true)],
      deployer,
    );
    expect(oldOwnerBlocked.result).toBeErr(Cl.uint(100));

    const newOwnerAllowed = simnet.callPublicFn(
      CONTRACT,
      "set-minter",
      [Cl.principal(wallet2), Cl.bool(true)],
      wallet1,
    );
    expect(newOwnerAllowed.result).toBeOk(Cl.bool(true));
  });

  it("allows token holder to burn own balance and rejects unauthorized or zero burns", () => {
    simnet.callPublicFn(
      CONTRACT,
      "mint",
      [Cl.uint(5_000_000), Cl.principal(wallet1)],
      deployer,
    );

    const unauthorizedBurn = simnet.callPublicFn(
      CONTRACT,
      "burn",
      [Cl.uint(1_000_000), Cl.principal(wallet1)],
      wallet2,
    );
    expect(unauthorizedBurn.result).toBeErr(Cl.uint(102));

    const zeroBurn = simnet.callPublicFn(
      CONTRACT,
      "burn",
      [Cl.uint(0), Cl.principal(wallet1)],
      wallet1,
    );
    expect(zeroBurn.result).toBeErr(Cl.uint(103));

    const validBurn = simnet.callPublicFn(
      CONTRACT,
      "burn",
      [Cl.uint(2_000_000), Cl.principal(wallet1)],
      wallet1,
    );
    expect(validBurn.result).toBeOk(Cl.bool(true));

    const balAfter = simnet.callReadOnlyFn(
      CONTRACT,
      "get-balance",
      [Cl.principal(wallet1)],
      deployer,
    );
    expect(balAfter.result).toBeOk(Cl.uint(3_000_000));
  });
});
