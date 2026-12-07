/**
 * StaySearch Application Configuration
 *
 * CONTACT DETAILS:
 * Replace 'YOUR_WHATSAPP_NUMBER_HERE' with your official WhatsApp phone number or URL.
 * Examples:
 *   - Phone number: '919987091858'
 *   - WhatsApp URL: 'https://wa.me/919987091858'
 */
export const STAYSEARCH_WHATSAPP = 'YOUR_WHATSAPP_NUMBER_HERE';

/**
 * Helper to ensure a full https://wa.me/... link is generated
 * regardless of whether STAYSEARCH_WHATSAPP is a raw number or a full URL.
 */
export const getStaySearchWhatsAppUrl = (message?: string): string => {
  let base = STAYSEARCH_WHATSAPP;
  if (!base.startsWith('http://') && !base.startsWith('https://')) {
    base = base.startsWith('wa.me') ? `https://${base}` : `https://wa.me/${base}`;
  }
  if (message) {
    const separator = base.includes('?') ? '&' : '?';
    return `${base}${separator}text=${encodeURIComponent(message)}`;
  }
  return base;
};
