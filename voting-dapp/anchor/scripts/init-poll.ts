import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { PublicKey } from '@solana/web3.js';
import { Votingdapp } from '../target/types/votingdapp';
import IDL from '../target/idl/votingdapp.json' with { type: 'json' };
import BN from 'bn.js';

const votingAddress = new PublicKey("5BRQ9GKCVYEbXjW8Vb8LP4pytgtHmMV9MD1m9HwDwg45");

async function main() {
  // Connect to local validator
  const connection = new anchor.web3.Connection("http://localhost:8899", "confirmed");
  
  // Load wallet from default keypair location
  const wallet = anchor.Wallet.local();
  
  const provider = new anchor.AnchorProvider(connection, wallet, {
    commitment: "confirmed",
  });

  const votingProgram = new Program<Votingdapp>(IDL as Votingdapp, provider);

  console.log("Initializing poll...");
  
  // Check if poll already exists
  const [pollAddress] = PublicKey.findProgramAddressSync(
    [new BN(1).toArrayLike(Buffer, 'le', 8)],
    votingAddress,
  );

  try {
    const existingPoll = await votingProgram.account.poll.fetch(pollAddress);
    console.log("Poll already exists:", existingPoll);
  } catch {
    // Poll doesn't exist, create it
    await votingProgram.methods.initializePoll(
      new BN(1),
      "What is your favorite type of peanut butter?",
      new BN(0),
      new BN(1821246480),
    ).rpc();
    console.log("Poll created!");
  }

  // Initialize candidates
  console.log("Initializing candidates...");
  
  const [smoothAddress] = PublicKey.findProgramAddressSync(
    [new BN(1).toArrayLike(Buffer, 'le', 8), Buffer.from("Smooth")],
    votingAddress,
  );

  const [crunchyAddress] = PublicKey.findProgramAddressSync(
    [new BN(1).toArrayLike(Buffer, 'le', 8), Buffer.from("Crunchy")],
    votingAddress,
  );

  try {
    await votingProgram.account.candidate.fetch(smoothAddress);
    console.log("Smooth candidate already exists");
  } catch {
    await votingProgram.methods.initializeCandidate("Smooth", new BN(1)).rpc();
    console.log("Smooth candidate created!");
  }

  try {
    await votingProgram.account.candidate.fetch(crunchyAddress);
    console.log("Crunchy candidate already exists");
  } catch {
    await votingProgram.methods.initializeCandidate("Crunchy", new BN(1)).rpc();
    console.log("Crunchy candidate created!");
  }

  // Fetch and display final state
  const poll = await votingProgram.account.poll.fetch(pollAddress);
  const smooth = await votingProgram.account.candidate.fetch(smoothAddress);
  const crunchy = await votingProgram.account.candidate.fetch(crunchyAddress);

  console.log("\n=== Poll Created ===");
  console.log("Poll ID:", poll.pollId.toString());
  console.log("Description:", poll.description);
  console.log("Candidates:", poll.candidateAmount.toString());
  console.log("\n=== Candidates ===");
  console.log("Smooth votes:", smooth.candidateVotes.toString());
  console.log("Crunchy votes:", crunchy.candidateVotes.toString());
}

main().catch(console.error);
