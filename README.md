# Tokens SPL y Token Extensions (Cashback) - Sistema de Reservas Cashback Solana

Este proyecto integra un sistema de recompensas (cashback) sobre un programa de reservas en Solana, utilizando **Token-2022** con las extensiones `MetadataPointer` y `PermanentDelegate` [@WayLearnLatam.](https://github.com/WayLearnLatam).

## 🚀 ¿Qué hace el proyecto?
1. Permite crear un token Token-2022 con Metadata, 2 decimales y una reserva inicial de 1,000,000 de tokens.
2. Al crear un espacio/reserva en el frontend, se envía una transacción a Solana.
3. Inmediatamente después, se calcula un 5% del precio del espacio y se transfieren tokens de recompensa al usuario usando `TransferChecked`.
4. El frontend incluye una interfaz para consultar el saldo y el desglose (reserva inicial vs. cashback acumulado).

## ⚙️ Tecnologías
- Token-2022 (`@solana/spl-token` y `@solana/spl-token-metadata`).
- Frontend en React + Vite.
- Wallet: Solflare (Devnet).

## 🔗 Evidencias de Funcionamiento (Devnet)

Aquí están las transacciones verificables que demuestran el flujo completo:

### 1. Creación del Token (Mint e inicialización)
Esta transacción demuestra la creación del token con todas sus extensiones, la creación de la ATA y la emisión de los 1,000,000 de tokens a la reserva.
- **Instrucciones:** Create Account, Initialize Metadata Pointer, Initialize Permanent Delegate, Initialize Mint, Initialize Token Metadata, Create Idempotent ATA, Mint To Checked.
- **Enlace:** [Ver en Solana Explorer](https://explorer.solana.com/tx/4YQw9FGbVQMbpGMcNDrx9KANuepiATGwzosBm89JvNv6nbQfjr21y2a7PLbaDhUej7ky6bABcZeXFRSBzBTcZjMf?cluster=devnet)

### 2. Creación de Espacio y Transferencia de Cashback
Estas transacciones demuestran la creación del espacio en el programa de Rust y la posterior transferencia de tokens de recompensa.
- **Creación del Espacio:** [Ver en Solana Explorer](https://explorer.solana.com/tx/5FSWDxLxg384F3sEcCJ6YunnVXex85eFDUNVcr4nQKH3peQZfRtD4UH69bzStNKDbNd8dViiXUtynqVXti4NjC5R?cluster=devnet)
- **Transferencia de Cashback (TransferChecked):** [Ver en Solana Explorer](https://explorer.solana.com/tx/RaF73zxEMd8SUaWq19nieB2eXKfa8GWtn4hirDC5Qb8oM4vY6mSKHom6cpBGT9v3KAjCaPFfLX7WDnqGT4xgvKK?cluster=devnet)

### 3. Cuenta de Prueba (Wallet del Negocio)
Para consultar el saldo y ver el desglose en la interfaz web, se utilizó la siguiente dirección pública:
- **Wallet:** `Aq1xwwqZmpRU9G9vVSjtRZDpTcryQz99xj39cBezJqj6`

## ✅ Pruebas realizadas
1. **Creación de Token:** El token `Cashback Reservas` (CBK) fue creado con 2 decimales, Metadata y 1,000,000 en reserva.
2. **Creación de espacio con cashback:** Se creó el espacio "Oficina Demo 2" y se envió un 5% en tokens de recompensa en la misma operación (ver transacciones arriba).
3. **Consulta de saldo:** El frontend permite consultar el saldo de cualquier wallet, mostrando el desglose de la reserva inicial y el cashback acumulado.

## 💡 Limitaciones
El cálculo del cashback se hace en el frontend (cliente), no en el programa on-chain. Para una versión de producción, se debería implementar dentro del programa de Rust. La configuración del mint se guarda en `localStorage`.