import { ActionPostRequest, ACTIONS_CORS_HEADERS, createPostResponse, type ActionGetResponse } from "@solana/actions";
import { Connection, PublicKey, Transaction } from "@solana/web3.js";
import { Votingdapp } from "@/../anchor/target/types/votingdapp"
import { BN, Program} from "@coral-xyz/anchor"
import { Anchor } from "lucide-react";
const IDL = require('@/../anchor/target/idl/votingdapp.json');

export const OPTIONS = GET;

export async function GET(request: Request) {
    const actionMetadata: ActionGetResponse = {
        icon: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSStZrYKiJ_VoW68hzASbepNEGVPKed3oBbhQ&s",
        title: "Vote for your favorite type of peanut butter",
        description: "Vote between crunchy and smooth peanut bomba butter",
        label: "Vote",
        links: {
            actions: [
                {
                    label: "Vote for Crunchy",
                    href: "/api/vote?candidate=Crunchy",
                    type: "transaction"
                },
                {
                    label: "Vote for Smooth",
                    href: "/api/vote?candidate=Smooth",
                    type: "transaction"
                }
            ]

            
        }
    }
    return Response.json(actionMetadata, {headers: ACTIONS_CORS_HEADERS});
}

export async function POST(request: Request) {
    const connection = new Connection("http://127.0.0.1:8899", "confirmed");
    const program: Program<Votingdapp> = new Program(IDL, {connection});

    const url = new URL(request.url);
    const candidate = url.searchParams.get("candidate");

    if (candidate != "Crunchy" && candidate != "Smooth") {
        return new Response("Invalid candidate", {status: 400, headers: ACTIONS_CORS_HEADERS});
    }

    const body: ActionPostRequest = await request.json();
    let voter;
    
    try {
        voter = new PublicKey(body.account);
    }
    catch (error){
        return new Response("Invalid account", {status: 400, headers: ACTIONS_CORS_HEADERS});
    }

    const instruction = await program.methods
        .vote(candidate, new BN(1))  // candidate_name, poll_id
        .accounts({
            signer: voter,
        })
        .instruction();


    const blockhash = await connection.getLatestBlockhash();

    const transaction = new Transaction({
        feePayer: voter,
        blockhash: blockhash.blockhash,
        lastValidBlockHeight: blockhash.lastValidBlockHeight,
    }).add(instruction)

    const response = await createPostResponse({
        fields: {
            type: "transaction",
            transaction: transaction
        }
    })

    return Response.json(response, { headers: ACTIONS_CORS_HEADERS});
}