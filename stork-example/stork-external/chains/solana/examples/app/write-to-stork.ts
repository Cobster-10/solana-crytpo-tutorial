#!/usr/bin/env npx ts-node
/// <reference types="node" />
/**
 * Simplified script to write Stork price data to the official Stork contract.
 *
 * Designed for use with Surfpool: the Stork contract is loaded from mainnet,
 * and this script only needs to push price updates to it.
 *
 * Requires: ANCHOR_PROVIDER_URL, ANCHOR_WALLET
 * Usage: npx ts-node ./app/write-to-stork.ts write <assets> <api-endpoint> <api-key> [options]
 */

import { Command } from "commander";
import * as anchor from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import * as fs from "fs";

const STORK_TREASURY_SEED = Buffer.from("stork_treasury");
const STORK_FEED_SEED = Buffer.from("stork_feed");

// Official Stork program ID (mainnet) - Surfpool loads this from mainnet
const STORK_PROGRAM_ID = "stork1JUZMKYgjNagHiK2KdMmb42iTnYe9bYUCDUk8n";

const anchorProviderUrl = process.env.ANCHOR_PROVIDER_URL;
const anchorWallet = process.env.ANCHOR_WALLET;

if (!anchorProviderUrl || !anchorWallet) {
  throw new Error("ANCHOR_PROVIDER_URL and ANCHOR_WALLET must be set");
}

function hexStringToByteArray(hexString: string): number[] {
  if (hexString.startsWith("0x")) {
    hexString = hexString.slice(2);
  }
  return Array.from(Buffer.from(hexString, "hex"));
}

/** Wrap byte array for Anchor tuple structs (Bytes32) */
function wrapBytes(bytes: number[]): { 0: number[] } {
  return { 0: bytes };
}

function getStorkProgram(provider: anchor.AnchorProvider): anchor.Program {
  const idl = require("../idl/stork.json");
  return new anchor.Program(idl, provider);
}

async function writeToFeeds(
  assetPairs: string,
  restUrl: string,
  authKey: string,
  opts: { treasuryId?: string; report?: boolean }
): Promise<void> {
  const provider = anchor.AnchorProvider.env();
  const payerKeypair = anchor.web3.Keypair.fromSecretKey(
    Uint8Array.from(JSON.parse(fs.readFileSync(anchorWallet!, "utf-8")))
  );
  anchor.setProvider(provider);

  const program = getStorkProgram(provider);

  const result = await fetch(
    `${restUrl}/v1/prices/latest?assets=${encodeURIComponent(assetPairs)}`,
    {
      headers: { Authorization: `Basic ${authKey}` },
    }
  );

  const rawJson = await result.text();

  if (!result.ok) {
    throw new Error(`Stork API error (${result.status}): ${rawJson.slice(0, 200)}`);
  }

  const safeJsonText = rawJson.replace(
    /(?<!["\d])\b\d{16,}\b(?!["])/g,
    (match) => `"${match}"`
  );
  const responseData = JSON.parse(safeJsonText);

  if (!responseData?.data) {
    throw new Error(
      `Stork API returned unexpected format. Response: ${JSON.stringify(responseData).slice(0, 300)}`
    );
  }

  const treasuryIdNum =
    !opts.treasuryId || opts.treasuryId === ""
      ? Math.floor(Math.random() * 256)
      : parseInt(opts.treasuryId, 10);

  console.log(`Treasury ID: ${treasuryIdNum}`);
  console.log(`Assets: ${assetPairs}`);

  const [treasuryPDA] = PublicKey.findProgramAddressSync(
    [STORK_TREASURY_SEED, new Uint8Array([treasuryIdNum])],
    new PublicKey(STORK_PROGRAM_ID)
  );

  const instructions = await Promise.all(
    Object.values(responseData.data).map((data: any) => {
      const price = data.stork_signed_price;
      const sig = price.timestamped_signature.signature;
      const encodedAssetId = hexStringToByteArray(price.encoded_asset_id);

      const updateData = {
        temporalNumericValue: {
          timestampNs: new anchor.BN(price.timestamped_signature.timestamp),
          quantizedValue: new anchor.BN(price.price),
        },
        id: wrapBytes(encodedAssetId),
        publisherMerkleRoot: wrapBytes(hexStringToByteArray(price.publisher_merkle_root)),
        valueComputeAlgHash: wrapBytes(hexStringToByteArray(price.calculation_alg.checksum)),
        r: wrapBytes(hexStringToByteArray(sig.r)),
        s: wrapBytes(hexStringToByteArray(sig.s)),
        v: hexStringToByteArray(sig.v)[0],
        treasuryId: treasuryIdNum,
      };

      const [feedPDA] = PublicKey.findProgramAddressSync(
        [STORK_FEED_SEED, Buffer.from(encodedAssetId)],
        new PublicKey(STORK_PROGRAM_ID)
      );

      return program.methods
        .updateTemporalNumericValueEvm(updateData)
        .accounts({
          treasury: treasuryPDA,
          feed: feedPDA,
          payer: payerKeypair.publicKey,
        })
        .instruction();
    })
  );

  const tx = new anchor.web3.Transaction();
  tx.add(...instructions);

  const sig = await provider.sendAndConfirm(tx, [payerKeypair]);
  console.log(`Success! TX: ${sig}`);

  if (opts.report) {
    const details = await provider.connection.getParsedTransaction(sig, {
      commitment: "confirmed",
    });
    if (details?.meta) {
      console.log("Compute units used:", details.meta.computeUnitsConsumed);
    }
  }
}

const program = new Command();

program
  .name("write-to-stork")
  .description("Write Stork price data to the official Stork contract (Surfpool/mainnet)")
  .version("0.1.0");

program
  .command("write")
  .description("Fetch prices from Stork API and write to the Stork contract")
  .argument("<assets>", "Asset pairs, comma-separated (e.g. BTCUSD,ETHUSD)")
  .argument("<api-endpoint>", "Stork REST API URL (e.g. https://rest.jp.stork-oracle.network)")
  .argument("<api-key>", "Your Stork API key")
  .option("-t, --treasury-id <id>", "Treasury ID 0-255 (default: random)", "")
  .option("-r, --report", "Report compute units used", false)
  .action(async (assets, apiEndpoint, apiKey, opts) => {
    try {
      await writeToFeeds(assets, apiEndpoint, apiKey, {
        treasuryId: opts.treasuryId,
        report: opts.report,
      });
    } catch (err) {
      console.error("Error:", err);
      process.exit(1);
    }
  });

program
  .command("get-feed")
  .description("Read latest price from a Stork feed (verify write succeeded)")
  .argument("<feed-id>", "Feed ID in hex (e.g. 7404e3d104ea7841c3d9e6fd20adfe99b4ad586bc08d8f3bd3afef894cf184de for BTCUSD)")
  .action(async (feedId) => {
    try {
      const provider = anchor.AnchorProvider.env();
      anchor.setProvider(provider);
      const program = getStorkProgram(provider);
      const [feedPda] = PublicKey.findProgramAddressSync(
        [STORK_FEED_SEED, Buffer.from(hexStringToByteArray(feedId))],
        new PublicKey(STORK_PROGRAM_ID)
      );
      const feed = await (program.account as any).temporalNumericValueFeed.fetch(feedPda);
      const val = feed.latestValue as any;
      const quantized = val.quantizedValue ?? val.quantized_value;
      const ts = val.timestampNs ?? val.timestamp_ns;
      console.log("Quantized value:", quantized?.toString?.() ?? quantized);
      console.log("Timestamp (ns):", ts?.toString?.() ?? ts);
    } catch (err) {
      console.error("Error:", err);
      process.exit(1);
    }
  });

program.parse();
