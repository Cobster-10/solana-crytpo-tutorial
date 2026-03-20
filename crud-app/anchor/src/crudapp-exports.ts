// Here we export some useful types and functions for interacting with the Anchor program.
import { Account, getBase58Decoder, SolanaClient } from 'gill'
import { getProgramAccountsDecoded } from './helpers/get-program-accounts-decoded'
import { 
  JournalEntryState, 
  JOURNAL_ENTRY_STATE_DISCRIMINATOR, 
  CRUDAPP_PROGRAM_ADDRESS, 
  getJournalEntryStateDecoder 
} from './client/js'
import CrudappIDL from '../target/idl/crudapp.json'

export type CrudappAccount = Account<JournalEntryState, string>

// Re-export the generated IDL and type
export { CrudappIDL }

export * from './client/js'

export function getCrudappProgramAccounts(rpc: SolanaClient['rpc']) {
  return getProgramAccountsDecoded(rpc, {
    decoder: getJournalEntryStateDecoder(),
    filter: getBase58Decoder().decode(JOURNAL_ENTRY_STATE_DISCRIMINATOR),
    programAddress: CRUDAPP_PROGRAM_ADDRESS,
  })
}
