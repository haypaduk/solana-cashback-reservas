import { Cashback } from './Cashback';
import { useMemo, useState } from 'react';
import { ConnectionProvider, WalletProvider, useWallet, useConnection } from '@solana/wallet-adapter-react';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { PhantomWalletAdapter } from '@solana/wallet-adapter-wallets';
import { WalletModalProvider, WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { clusterApiUrl, PublicKey, SystemProgram, Transaction } from '@solana/web3.js';
import { AnchorProvider, Program, BN } from '@coral-xyz/anchor';
import idl from './idl/reservas_espacios.json'; 
import { crearInstruccionCashback } from './solana/lealtad';

import '@solana/wallet-adapter-react-ui/styles.css';

const PROGRAM_ID = new PublicKey("DCBhMVdZLirSQ1LtubUPDJHpMzm25naVrHMdngx5upxu");

function AppContent() {
  const wallet = useWallet();
  const { connection } = useConnection();
  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('1000');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  
  // NUEVO: Estado para guardar el enlace de la transacción
  const [firmaCashback, setFirmaCashback] = useState('');

  const getProgram = () => {
    if (!wallet.publicKey) return null;
    const provider = new AnchorProvider(connection, wallet as any, { commitment: 'confirmed' });
    return new Program(idl as any, PROGRAM_ID, provider);
  };

  const handleCrearEspacio = async () => {
    try {
      setLoading(true);
      setStatus('Esperando aprobación de la wallet...');
      setFirmaCashback(''); // Limpiar firma anterior
      
      const program = getProgram();
      if (!program || !wallet.publicKey || !wallet.signTransaction) throw new Error("Conecta tu wallet primero");
      
      const [espacioPDA] = PublicKey.findProgramAddressSync(
        [Buffer.from("espacio"), Buffer.from(nombre)],
        PROGRAM_ID
      );

      await program.methods
        .crearEspacio(nombre, new BN(Number(precio)))
        .accounts({
          espacio: espacioPDA,
          authority: wallet.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .rpc({ commitment: "confirmed" });

      const mintGuardado = localStorage.getItem('cashback_mint');
      
      if (mintGuardado) {
        setStatus('¡Espacio creado! Enviando tokens de lealtad...');
        const mintPubkey = new PublicKey(mintGuardado);
        const destinatario = wallet.publicKey;
        const montoVenta = Number(precio);
        
        const instrucciones = await crearInstruccionCashback(
          connection,
          wallet,
          mintPubkey,
          destinatario,
          montoVenta,
          5
        );

        const tx = new Transaction().add(...instrucciones);
        const { blockhash } = await connection.getLatestBlockhash();
        tx.recentBlockhash = blockhash;
        tx.feePayer = wallet.publicKey;
        
        const signed = await wallet.signTransaction(tx);
        const txId = await connection.sendRawTransaction(signed.serialize());
        await connection.confirmTransaction(txId, "confirmed");
        
        // NUEVO: Guardamos la firma para mostrarla
        setFirmaCashback(txId);
        setStatus(`Espacio "${nombre}" creado y se enviaron 5% de tokens de lealtad.`);
      } else {
        setStatus(`Espacio "${nombre}" creado con éxito (sin cashback).`);
      }
      
      setNombre('');
    } catch (error: any) {
      console.error(error);
      setStatus(` Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '800px', margin: '0 auto' }}>
      <h1>Reservas Espacios (Devnet)</h1>
      
      <div style={{ marginBottom: '20px' }}>
        <WalletMultiButton />
      </div>

      <Cashback /> 
      
      <div style={{ padding: '20px', border: '1px solid #444', borderRadius: '8px', backgroundColor: '#1e1e1e', color: '#fff' }}>
        <h2>Crear un Espacio</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <input 
            type="text" 
            placeholder="Nombre del espacio (ej: Oficina 101)" 
            value={nombre} 
            onChange={(e) => setNombre(e.target.value)} 
            style={{ padding: '10px', borderRadius: '4px', border: '1px solid #555', backgroundColor: '#333', color: '#fff' }}
          />
          <input 
            type="number" 
            placeholder="Precio por hora" 
            value={precio} 
            onChange={(e) => setPrecio(e.target.value)} 
            style={{ padding: '10px', borderRadius: '4px', border: '1px solid #555', backgroundColor: '#333', color: '#fff' }}
          />
          <button 
            onClick={handleCrearEspacio} 
            disabled={!wallet.connected || loading} 
            style={{ padding: '10px', cursor: wallet.connected ? 'pointer' : 'not-allowed', backgroundColor: wallet.connected ? '#14F195' : '#555', color: '#000', fontWeight: 'bold', border: 'none', borderRadius: '4px' }}
          >
            {loading ? 'Procesando...' : 'Crear Espacio'}
          </button>
        </div>
        {status && <p style={{ marginTop: '15px', padding: '10px', backgroundColor: '#333', borderRadius: '4px' }}>{status}</p>}
        
        {/* NUEVO: Enlace a la transacción en Explorer */}
        {firmaCashback && (
          <p style={{ marginTop: '10px' }}>
            <a 
              href={`https://explorer.solana.com/tx/${firmaCashback}?cluster=devnet`} 
              target="_blank" 
              rel="noreferrer"
              style={{ color: '#14F195', textDecoration: 'underline' }}
            >
               Ver transacción de Cashback en Solana Explorer
            </a>
          </p>
        )}
      </div>
    </div>
  );
}

function App() {
  const network = WalletAdapterNetwork.Devnet;
  const endpoint = useMemo(() => clusterApiUrl(network), [network]);
  const wallets = useMemo(() => [new PhantomWalletAdapter()], []);

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <AppContent />
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}

export default App;