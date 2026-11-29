export const COCO_CHAIN_IDS = {
  POLYGON: 137,
  BASE: 8453,
} as const;

/** Native USDC on Polygon mainnet (137), 6 decimals. */
export const POLYGON_USDC =
  "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359" as const;

export function isCocoWebView(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(
      (window as unknown as { flutter_inappwebview?: { postMessage?: unknown } })
        .flutter_inappwebview?.postMessage
    )
  );
}

export function buildCocoLoginMessage(address: string, issuedAt: number): string {
  return `SOL BREACH · Coco Wallet verification\nAddress: ${address}\nTimestamp: ${issuedAt}`;
}

export function formatCocoError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.startsWith("USER_REJECTED:")) {
    return "Cancelaste la confirmación en Coco Wallet.";
  }
  if (msg.startsWith("INSUFFICIENT_FUNDS:")) {
    return "Saldo insuficiente para completar el monto.";
  }
  if (msg.startsWith("INSUFFICIENT_GAS_FUNDS:")) {
    return "Sin gas disponible para esta operación.";
  }
  if (msg.startsWith("FUNDING_FAILED:")) {
    return "No se pudo convertir desde tus otras monedas. No se cobró nada.";
  }
  if (msg.startsWith("FUNDING_PENDING:")) {
    return "La conversión está en camino a tu billetera. Tu dinero está a salvo; reintenta en unos segundos.";
  }
  if (msg.startsWith("NO_SESSION:")) {
    return "Inicia sesión en Coco Wallet para continuar.";
  }
  if (msg.startsWith("BUSY:")) {
    return "Ya hay otra confirmación abierta en Coco Wallet.";
  }
  if (msg.startsWith("NO_BRIDGE:")) {
    return "Abre esta URL dentro de Coco Wallet para usar tu billetera inteligente.";
  }
  if (msg.startsWith("TIMEOUT:")) {
    return "Coco Wallet tardó demasiado en responder. Reintenta.";
  }
  if (msg.startsWith("TX_FAILED:")) {
    return "La transacción falló en Polygon. Puedes reintentar.";
  }
  return msg || "Error al conectar con Coco Wallet.";
}
