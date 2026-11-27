import { useState } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { crearTokenOficial } from './solana/lealtad';
import { PublicKey } from '@solana/web3.js';
import { getAssociatedTokenAddressSync, TOKEN_2022_PROGRAM_ID } from '@solana/spl-token';

export function Cashback() {
  const { connection } = useConnection();
  const wallet = useWallet();
  
  const [nombre, setNombre] = useState('Cashback Reservas');
  const [simbolo, setSimbolo] = useState('CBK');
  const [mintCreado, setMintCreado] = useState<PublicKey | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');

  const [walletConsulta, setWalletConsulta] = useState('');
  const [saldo, setSaldo] = useState<{ total: number, reserva: number, cashback: number } | null>(null);
  const [loadingSaldo, setLoadingSaldo] = useState(false);
  const [statusSaldo, setStatusSaldo] = useState('');

  const handleCrearToken = async () => {
    if (!wallet.publicKey || !wallet.signTransaction) {
      setStatus('Conecta tu wallet primero');
      return;
    }

    try {
      setLoading(true);
      setStatus('Creando el Token-2022... (Aprobando en wallet)');
      
      const mint = await crearTokenOficial(connection, wallet, nombre, simbolo);      
      setMintCreado(mint);
      setStatus(`Token creado exitosamente. Dirección: ${mint.toBase58()}`);
      localStorage.setItem('cashback_mint', mint.toBase58());
      
    } catch (error: any) {
      console.error("ERROR COMPLETO:", error);
      setStatus(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const consultarSaldo = async () => {
    try {
      setLoadingSaldo(true);
      setStatusSaldo('');
      setSaldo(null);

      const mintGuardado = localStorage.getItem('cashback_mint');
      if (!mintGuardado) throw new Error("Primero debes crear el token.");
      
      const mint = new PublicKey(mintGuardado);
      const dueno = new PublicKey(walletConsulta);
      const ata = getAssociatedTokenAddressSync(mint, dueno, false, TOKEN_2022_PROGRAM_ID);

      const balance = await connection.getTokenAccountBalance(ata);
      const total = Number(balance.value.uiAmount);
      
      const reservaInicial = 1000000;
      const cashbackGanado = total > reservaInicial ? total - reservaInicial : 0;

      setSaldo({ total, reserva: reservaInicial, cashback: cashbackGanado });
      
    } catch (error: any) {
      if (error.message.includes("could not find account")) {
        setStatusSaldo("Esta wallet aún no tiene tokens (saldo 0).");
      } else {
        setStatusSaldo(`Error: ${error.message}`);
      }
    } finally {
      setLoadingSaldo(false);
    }
  };

  return (
    <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', flexWrap: 'wrap' }}>
      
      {/* Panel 1: Crear Token */}
      <div style={{ flex: 1, minWidth: '300px', padding: '20px', border: '1px solid #444', borderRadius: '8px', backgroundColor: '#1e1e1e', color: '#fff' }}>
        <h2>Configurar Token (Token-2022)</h2>
        <p>Crea el token que se usará para dar cashback.</p>
        
        <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
          <input 
            value={nombre} 
            onChange={(e) => setNombre(e.target.value)} 
            placeholder="Nombre"
            style={{ padding: '8px', borderRadius: '4px', border: '1px solid #555', backgroundColor: '#333', color: '#fff', width: '100%' }}
          />
          <input 
            value={simbolo} 
            onChange={(e) => setSimbolo(e.target.value)} 
            placeholder="Símbolo"
            style={{ padding: '8px', borderRadius: '4px', border: '1px solid #555', backgroundColor: '#333', color: '#fff', width: '80px' }}
          />
        </div>

        <button 
          onClick={handleCrearToken} 
          disabled={loading || !wallet.connected}
          style={{ padding: '10px', width: '100%', backgroundColor: wallet.connected ? '#14F195' : '#555', color: '#000', fontWeight: 'bold', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          {loading ? 'Creando Token...' : 'Crear Token y Reserva'}
        </button>

        {status && <p style={{ marginTop: '15px', fontSize: '14px' }}>{status}</p>}
        {mintCreado && (
          <p style={{ color: '#14F195', fontWeight: 'bold', fontSize: '12px', wordBreak: 'break-all' }}>
            Mint: {mintCreado.toBase58()}
          </p>
        )}
      </div>

      {/* Panel 2: Consultar Saldo */}
      <div style={{ flex: 1, minWidth: '300px', padding: '20px', border: '1px solid #444', borderRadius: '8px', backgroundColor: '#1e1e1e', color: '#fff' }}>
        <h2>Saldo de un cliente</h2>
        <p>Consulta cuántos tokens tiene una wallet.</p>
        
        <input 
          value={walletConsulta} 
          onChange={(e) => setWalletConsulta(e.target.value)} 
          placeholder="Dirección de la wallet"
          style={{ padding: '8px', borderRadius: '4px', border: '1px solid #555', backgroundColor: '#333', color: '#fff', width: '100%', marginBottom: '15px' }}
        />

        <button 
          onClick={consultarSaldo} 
          disabled={loadingSaldo || !walletConsulta}
          style={{ padding: '10px', width: '100%', backgroundColor: '#9945FF', color: '#fff', fontWeight: 'bold', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
        >
          {loadingSaldo ? 'Consultando...' : 'Consultar Saldo'}
        </button>

        {saldo !== null && (
          <div style={{ marginTop: '15px', padding: '15px', backgroundColor: '#333', borderRadius: '4px' }}>
            <p style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#aaa' }}>Desglose de la cuenta:</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
              <span>Reserva inicial:</span>
              <strong>{saldo.reserva.toLocaleString()}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
              <span>Cashback acumulado:</span>
              <strong style={{ color: '#14F195' }}>+{saldo.cashback.toLocaleString()}</strong>
            </div>
            <hr style={{ borderColor: '#555', margin: '10px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px' }}>
              <span>Total:</span>
              <strong>{saldo.total.toLocaleString()}</strong>
            </div>
          </div>
        )}
        {statusSaldo && <p style={{ marginTop: '10px', fontSize: '14px', color: '#ff6b6b' }}>{statusSaldo}</p>}
      </div>
    </div>
  );
}