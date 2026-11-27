import { Keypair, PublicKey, Transaction, type Connection } from '@solana/web3.js';
import { TOKEN_2022_PROGRAM_ID } from '@solana/spl-token';
import { 
  TOKEN_2022_PROGRAM_ID as TOKEN_ID, 
  ASSOCIATED_TOKEN_PROGRAM_ID, 
  ExtensionType, 
  getMintLen, 
  TYPE_SIZE, 
  LENGTH_SIZE,
  getAssociatedTokenAddressSync, 
  createAssociatedTokenAccountIdempotentInstruction,
  createInitializeMetadataPointerInstruction, 
  createInitializePermanentDelegateInstruction,
  createInitializeMintInstruction, 
  createMintToCheckedInstruction, 
  createTransferCheckedInstruction,
} from '@solana/spl-token';
import { createInitializeInstruction, pack, type TokenMetadata } from '@solana/spl-token-metadata';

export const DECIMALES = 2;
export const RESERVA_INICIAL = 1_000_000;

export const aBase = (tokens: number) => BigInt(Math.round(tokens * 10 ** DECIMALES));
export const aTokens = (base: bigint) => Number(base) / 10 ** DECIMALES;

// ==========================================
// EL CÓDIGO OFICIAL DE WAYLEARN (VERIFICADO)
// ==========================================
export async function crearTokenOficial(
  connection: Connection,
  wallet: any,
  nombreToken: string,
  simbolo: string
) {
  const mintKeypair = Keypair.generate();
  const mint = mintKeypair.publicKey;
  
  const metadata: TokenMetadata = {
    mint: mint,
    updateAuthority: wallet.publicKey,
    name: nombreToken,
    symbol: simbolo,
    uri: '',
    additionalMetadata: [],
  };

  // Cálculo exacto de espacio y renta
  const mintLen = getMintLen([ExtensionType.MetadataPointer, ExtensionType.PermanentDelegate]);
  const metadataLen = TYPE_SIZE + LENGTH_SIZE + pack(metadata).length;
  const lamports = await connection.getMinimumBalanceForRentExemption(mintLen + metadataLen);

  const tx = new Transaction().add(
    // 1. Crear cuenta
    (await import('@solana/web3.js')).SystemProgram.createAccount({
      fromPubkey: wallet.publicKey,
      newAccountPubkey: mint,
      space: mintLen,
      lamports,
      programId: TOKEN_ID,
    }),
    // 2. Extensiones
    createInitializeMetadataPointerInstruction(mint, wallet.publicKey, mint, TOKEN_ID),
    createInitializePermanentDelegateInstruction(mint, wallet.publicKey, TOKEN_ID),
    // 3. Mint
    createInitializeMintInstruction(mint, DECIMALES, wallet.publicKey, null, TOKEN_ID),
    // 4. Metadata
    createInitializeInstruction({
      programId: TOKEN_ID,
      metadata: mint,
      updateAuthority: wallet.publicKey,
      mint: mint,
      mintAuthority: wallet.publicKey,
      name: metadata.name,
      symbol: metadata.symbol,
      uri: metadata.uri,
    }),
    // 5. ATA y reserva
    createAssociatedTokenAccountIdempotentInstruction(
      wallet.publicKey, 
      getAssociatedTokenAddressSync(mint, wallet.publicKey, false, TOKEN_ID, ASSOCIATED_TOKEN_PROGRAM_ID), 
      wallet.publicKey, 
      mint, 
      TOKEN_ID, 
      ASSOCIATED_TOKEN_PROGRAM_ID
    ),
    createMintToCheckedInstruction(
      mint, 
      getAssociatedTokenAddressSync(mint, wallet.publicKey, false, TOKEN_ID, ASSOCIATED_TOKEN_PROGRAM_ID), 
      wallet.publicKey, 
      aBase(RESERVA_INICIAL), 
      DECIMALES, 
      [], 
      TOKEN_ID
    )
  );

  const { blockhash } = await connection.getLatestBlockhash();
  tx.recentBlockhash = blockhash;
  tx.feePayer = wallet.publicKey;
  
  // LA MAGIA: Firmar con la wallet Y el mintKeypair a la vez
  tx.partialSign(mintKeypair);
  const signedTx = await wallet.signTransaction(tx);
  
  const txId = await connection.sendRawTransaction(signedTx.serialize(), { skipPreflight: true });
  await connection.confirmTransaction(txId, "confirmed");

  return mint;
}

export async function crearInstruccionCashback(
  connection: any,
  wallet: any,
  mint: PublicKey,
  destinatario: PublicKey,
  montoVenta: number,
  porcentaje: number
) {
  const DECIMALES = 2;
  const cantidadBase = BigInt(Math.floor((montoVenta * porcentaje) / 100 * Math.pow(10, DECIMALES)));
  if (cantidadBase <= 0) throw new Error("El monto es muy bajo para generar recompensa");

  const ataOrigen = getAssociatedTokenAddressSync(mint, wallet.publicKey, false, TOKEN_2022_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID);
  const ataDestino = getAssociatedTokenAddressSync(mint, destinatario, false, TOKEN_2022_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID);

  const instrucciones = [];

  const infoDestino = await connection.getAccountInfo(ataDestino);
  if (!infoDestino) {
    instrucciones.push(
      createAssociatedTokenAccountIdempotentInstruction(
        wallet.publicKey,
        ataDestino,
        destinatario,
        mint,
        TOKEN_2022_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
      )
    );
  }

  instrucciones.push(
    createTransferCheckedInstruction(
      ataOrigen,
      mint,
      ataDestino,
      wallet.publicKey,
      cantidadBase,
      DECIMALES,
      [],
      TOKEN_2022_PROGRAM_ID
    )
  );

  return instrucciones;
}