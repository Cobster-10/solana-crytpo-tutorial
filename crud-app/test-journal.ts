// Quick test script for the journal program using @coral-xyz/anchor approach
import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { Connection, PublicKey, Keypair } from '@solana/web3.js';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

// Load IDL
const idl = JSON.parse(fs.readFileSync('./anchor/target/idl/crudapp.json', 'utf8'));
const PROGRAM_ID = new PublicKey('J68Taq8sCU8fWpkpiFgZXKFmvxkBtZ1fGKP5aMziwy4R');

async function main() {
  console.log('Testing Journal Program with Anchor...');
  console.log('Program ID:', PROGRAM_ID.toBase58());
  
  // Setup connection
  const connection = new Connection('http://127.0.0.1:8899', 'confirmed');
  
  // Load default keypair
  const keypairPath = path.join(os.homedir(), '.config/solana/id.json');
  const secretKey = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  const payer = Keypair.fromSecretKey(Uint8Array.from(secretKey));
  
  console.log('Payer:', payer.publicKey.toBase58());
  
  // Get balance
  const balance = await connection.getBalance(payer.publicKey);
  console.log('Balance:', balance / 1e9, 'SOL');
  
  // Setup Anchor provider
  const wallet = new anchor.Wallet(payer);
  const provider = new anchor.AnchorProvider(connection, wallet, {});
  anchor.setProvider(provider);
  
  // Create program
  const program = new Program(idl, provider);
  
  // Create a journal entry
  const title = 'TestEntry' + Date.now();
  const message = 'This is a test message from CLI';
  
  console.log('\nCreating journal entry...');
  console.log('Title:', title);
  console.log('Message:', message);
  
  // Derive PDA
  const [journalEntryPda] = PublicKey.findProgramAddressSync(
    [Buffer.from(title), payer.publicKey.toBuffer()],
    PROGRAM_ID
  );
  console.log('Journal Entry PDA:', journalEntryPda.toBase58());
  
  try {
    const tx = await program.methods
      .createJournalEntry(title, message)
      .accounts({
        journalEntry: journalEntryPda,
        owner: payer.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();
    
    console.log('✅ SUCCESS! Signature:', tx);
    
    // Verify the entry was created
    const entry = await program.account.journalEntryState.fetch(journalEntryPda);
    console.log('\nFetched Entry:');
    console.log('  Owner:', entry.owner.toBase58());
    console.log('  Title:', entry.title);
    console.log('  Message:', entry.message);
  } catch (error) {
    console.error('❌ FAILED:', error);
  }
}

main().catch(console.error);
