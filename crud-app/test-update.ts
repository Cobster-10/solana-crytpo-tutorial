import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { Connection, PublicKey, Keypair } from '@solana/web3.js';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

const idl = JSON.parse(fs.readFileSync('./anchor/target/idl/crudapp.json', 'utf8'));
const PROGRAM_ID = new PublicKey('J68Taq8sCU8fWpkpiFgZXKFmvxkBtZ1fGKP5aMziwy4R');

async function main() {
  const connection = new Connection('http://127.0.0.1:8899', 'confirmed');
  const keypairPath = path.join(os.homedir(), '.config/solana/id.json');
  const secretKey = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  const payer = Keypair.fromSecretKey(Uint8Array.from(secretKey));
  
  const wallet = new anchor.Wallet(payer);
  const provider = new anchor.AnchorProvider(connection, wallet, {});
  const program = new Program(idl, provider);
  
  const title = 'UpdateTest' + Date.now();
  const message1 = 'Original message';
  
  const [journalEntryPda] = PublicKey.findProgramAddressSync(
    [Buffer.from(title), payer.publicKey.toBuffer()],
    PROGRAM_ID
  );
  
  console.log('Creating entry...');
  await program.methods
    .createJournalEntry(title, message1)
    .accounts({
      journalEntry: journalEntryPda,
      owner: payer.publicKey,
      systemProgram: anchor.web3.SystemProgram.programId,
    })
    .rpc();
  
  let entry = await program.account.journalEntryState.fetch(journalEntryPda);
  console.log('Created:', entry.title, '-', entry.message);
  
  // Now update - args are now (title, message)
  const message2 = 'Updated message!';
  console.log('\nUpdating entry...');
  
  const tx = await program.methods
    .updateJournalEntry(title, message2)  // Fixed: title first, then message
    .accounts({
      journalEntry: journalEntryPda,
      owner: payer.publicKey,
      systemProgram: anchor.web3.SystemProgram.programId,
    })
    .rpc();
  
  console.log('✅ Update signature:', tx);
  
  entry = await program.account.journalEntryState.fetch(journalEntryPda);
  console.log('After update:', entry.title, '-', entry.message);
}

main().catch(console.error);
