'use client'

import { useWallet } from '@solana/wallet-adapter-react'
import { ExplorerLink } from '../cluster/cluster-ui'
import { WalletButton } from '../solana/solana-provider'
import { useVestingProgram } from './vesting-data-access'
import { VestingCreate, VestingProgram } from './vesting-ui'
import { AppHero } from '../app-hero'
import { ellipsify } from '@/lib/utils'

export default function VestingFeature() {
  const { publicKey } = useWallet()
  const { programId } = useVestingProgram()

  return publicKey ? (
    <div>
      <AppHero title="Vesting" subtitle={'Run the program by clicking the "Run program" button.'}>
        <p className="mb-6">
          <ExplorerLink path={`account/${programId}`} label={ellipsify(programId.toString())} />
        </p>
        <VestingCreate />
      </AppHero>
      <VestingProgram />
    </div>
  ) : (
    <div className="max-w-4xl mx-auto">
      <div className="hero py-[64px]">
        <div className="hero-content text-center">
          <WalletButton className="btn btn-primary" />
        </div>
      </div>
    </div>
  )
}
