// Envoie un événement aux pixels Meta et TikTok s'ils sont configurés (voir src/config.ts).
declare global {
  interface Window { fbq?: (...a: unknown[]) => void; ttq?: { track: (...a: unknown[]) => void } }
}

const TT: Record<string, string> = { AddToCart: 'AddToCart', InitiateCheckout: 'InitiateCheckout', Purchase: 'CompletePayment', ViewContent: 'ViewContent' };

export function track(event: string, data: Record<string, unknown> = {}) {
  try { window.fbq?.('track', event, data); } catch {}
  try { window.ttq?.track(TT[event] ?? event, data); } catch {}
}
