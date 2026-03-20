"use client";

import { PublicKey } from "@solana/web3.js";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { toastTx } from "@/components/toast-tx";
import { useSolana } from "@/components/solana/use-solana";
import { useWalletUiSigner, UiWalletAccount } from "@wallet-ui/react";
import { useWalletUiSignAndSend } from "@wallet-ui/react-gill";
import { address } from "gill";
import {
  getCrudappProgramAccounts,
  getCreateJournalEntryInstructionAsync,
  getUpdateJournalEntryInstructionAsync,
  getDeleteJournalEntryInstructionAsync,
  CRUDAPP_PROGRAM_ADDRESS,
  getJournalEntryStateDecoder,
  type JournalEntryState,
} from "@project/anchor";

// ============================================
// MAIN HOOK: useJournalProgram
// ============================================

export function useJournalProgram() {
  const { cluster, client, account } = useSolana();
  const signAndSend = useWalletUiSignAndSend();
  const signer = useWalletUiSigner({ account: account as UiWalletAccount });

  // ============================================
  // QUERY: Fetch all journal entries
  // ============================================
  const accounts = useQuery({
    queryKey: ["journal", "all", { cluster: cluster.id }],
    queryFn: async () => {
      const programAccounts = await getCrudappProgramAccounts(client.rpc);
      return programAccounts.map((acc) => ({
        publicKey: new PublicKey(acc.address),
        account: acc.data,
      }));
    },
  });

  // ============================================
  // QUERY: Get program account info
  // ============================================
  const getProgramAccount = useQuery({
    queryKey: ["get-program-account", { cluster: cluster.id }],
    queryFn: async () => {
      const accountInfo = await client.rpc
        .getAccountInfo(CRUDAPP_PROGRAM_ADDRESS)
        .send();
      return { value: accountInfo };
    },
  });

  // ============================================
  // MUTATION: Create a new journal entry
  // ============================================
  interface CreateEntryArgs {
    title: string;
    message: string;
    owner: PublicKey;
  }

  const createEntry = useMutation<string, Error, CreateEntryArgs>({
    mutationKey: ["journalEntry", "create", { cluster: cluster.id }],

    mutationFn: async ({ title, message }) => {
      if (!account) throw new Error("Wallet not connected");

      try {
        console.log("=== CREATE JOURNAL ENTRY ===");
        console.log("Cluster:", cluster.id, cluster.name);
        console.log("Title:", title);
        console.log("Message:", message);
        console.log("Signer address:", signer.address);
        
        // Use the Codama-generated async instruction
        const instruction = await getCreateJournalEntryInstructionAsync({
          owner: signer,
          title,
          message,
        });

        console.log("Generated instruction:", instruction);
        console.log("Program address:", instruction.programAddress);
        console.log("Accounts:", JSON.stringify(instruction.accounts, (key, value) => 
          typeof value === 'bigint' ? value.toString() : value
        , 2));

        // Sign and send using Wallet-UI
        console.log("Calling signAndSend...");
        const signature = await signAndSend(instruction, signer);
        console.log("Transaction signature:", signature);
        return signature;
      } catch (error: unknown) {
        console.error("=== TRANSACTION ERROR ===");
        console.error("Error type:", (error as Error)?.constructor?.name);
        console.error("Error message:", (error as Error)?.message);
        console.error("Full error:", error);
        
        // Try to get more info from the error
        if (error && typeof error === 'object') {
          console.error("Error keys:", Object.keys(error));
          if ('logs' in error) console.error("Transaction logs:", (error as { logs: string[] }).logs);
          if ('code' in error) console.error("Error code:", (error as { code: number }).code);
        }
        throw error;
      }
    },

    onSuccess: (signature) => {
      toastTx(signature);
      accounts.refetch();
    },

    onError: (error) => {
      toast.error(`Failed to create journal entry: ${error.message}`);
    },
  });

  return {
    programId: CRUDAPP_PROGRAM_ADDRESS,
    accounts,
    getProgramAccount,
    createEntry,
  };
}

// ============================================
// HOOK: useJournalProgramAccount (for single account operations)
// ============================================

export function useJournalProgramAccount({
  account: journalEntryAccount,
}: {
  account: PublicKey;
}) {
  const { cluster, client, account: walletAccount } = useSolana();
  const { accounts } = useJournalProgram();
  const signAndSend = useWalletUiSignAndSend();
  const signer = useWalletUiSigner({
    account: walletAccount as UiWalletAccount,
  });

  // ============================================
  // QUERY: Fetch single account data
  // ============================================
  const accountQuery = useQuery({
    queryKey: [
      "journal",
      "fetch",
      journalEntryAccount.toBase58(),
      { cluster: cluster.id },
    ],
    queryFn: async () => {
      const accountInfo = await client.rpc
        .getAccountInfo(address(journalEntryAccount.toBase58()), { encoding: "base64" })
        .send();
      
      if (!accountInfo.value?.data) {
        return null;
      }
      
      // Decode the account data using the Codama decoder
      const decoder = getJournalEntryStateDecoder();
      const dataBytes = Buffer.from(accountInfo.value.data[0], "base64");
      const decoded = decoder.decode(new Uint8Array(dataBytes));
      
      return decoded as JournalEntryState;
    },
  });

  // ============================================
  // MUTATION: Update journal entry
  // ============================================
  interface UpdateEntryArgs {
    title: string;
    message: string;
  }

  const updateEntry = useMutation<string, Error, UpdateEntryArgs>({
    mutationKey: ["journalEntry", "update", { cluster: cluster.id }],

    mutationFn: async ({ title, message }) => {
      if (!walletAccount) throw new Error("Wallet not connected");

      try {
        console.log("=== UPDATE JOURNAL ENTRY ===");
        console.log("Title:", title);
        console.log("Message:", message);
        console.log("Signer:", signer.address);

        const instruction = await getUpdateJournalEntryInstructionAsync({
          owner: signer,
          message,
          title,
        });

        console.log("Instruction:", instruction);
        console.log("Accounts:", JSON.stringify(instruction.accounts, null, 2));

        const signature = await signAndSend(instruction, signer);
        console.log("Signature:", signature);
        return signature;
      } catch (error: unknown) {
        console.error("=== UPDATE ERROR ===");
        console.error("Error:", error);
        if (error && typeof error === 'object' && 'logs' in error) {
          console.error("Logs:", (error as { logs: string[] }).logs);
        }
        throw error;
      }
    },

    onSuccess: (signature) => {
      toastTx(signature);
      accounts.refetch();
      accountQuery.refetch();
    },

    onError: (error) => {
      toast.error(`Failed to update journal entry: ${error.message}`);
    },
  });

  // ============================================
  // MUTATION: Delete journal entry
  // ============================================
  const deleteEntry = useMutation<string, Error, string>({
    mutationKey: [
      "journal",
      "deleteEntry",
      journalEntryAccount.toBase58(),
      { cluster: cluster.id },
    ],

    mutationFn: async (title: string) => {
      if (!walletAccount) throw new Error("Wallet not connected");

      const instruction = await getDeleteJournalEntryInstructionAsync({
        owner: signer,
        title: title,
      });

      const signature = await signAndSend(instruction, signer);
      return signature;
    },

    onSuccess: (signature) => {
      toastTx(signature);
      accounts.refetch();
    },

    onError: (error) => {
      toast.error(`Failed to delete journal entry: ${error.message}`);
    },
  });

  return {
    accountQuery,
    updateEntry,
    deleteEntry,
  };
}



