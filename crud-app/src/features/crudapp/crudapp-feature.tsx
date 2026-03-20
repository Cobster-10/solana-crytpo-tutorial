import { useSolana } from '@/components/solana/use-solana'
import { WalletDropdown } from '@/components/wallet-dropdown'
import { AppHero } from '@/components/app-hero'
import { CrudappUiProgramExplorerLink } from './ui/crudapp-ui-program-explorer-link'
import { CrudappUiProgramGuard } from './ui/crudapp-ui-program-guard'
import { JournalCreate, JournalList } from './crudapp-ui'

export default function CrudappFeature() {
  const { account } = useSolana()

  return (
    <CrudappUiProgramGuard>
      <AppHero
        title="Journal Entries"
        subtitle={
          account
            ? "Create, update, and delete your journal entries on-chain."
            : 'Connect your wallet to get started.'
        }
      >
        <p className="mb-6">
          <CrudappUiProgramExplorerLink />
        </p>
        {!account && (
          <div style={{ display: 'inline-block' }}>
            <WalletDropdown />
          </div>
        )}
      </AppHero>
      
      {account && (
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="card bg-base-200">
            <div className="card-body">
              <h2 className="card-title">Create New Entry</h2>
              <JournalCreate />
            </div>
          </div>
          
          <div>
            <h2 className="text-2xl font-bold mb-4">Your Journal Entries</h2>
            <JournalList />
          </div>
        </div>
      )}
    </CrudappUiProgramGuard>
  )
}
