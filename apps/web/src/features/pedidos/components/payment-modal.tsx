import { useEffect, useState } from 'react';
import { getApiBaseUrl } from '../../../app/api-url';
import type { CartLine } from '../hooks/use-cart';

export function PaymentModal({ lines, total, whatsapp = '51918304067', onClose }: { lines: CartLine[]; total: number; whatsapp?: string; onClose: () => void }) {
  const [sending, setSending] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const displayPhone = whatsapp.replace(/^51/, '').replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
  const message = `Hola, quiero hacer este pedido:\n${lines.map(line => `• ${line.product.name} x${line.quantity} — S/ ${(line.product.price * line.quantity).toFixed(2)}`).join('\n')}\nTotal: S/ ${total.toFixed(2)}\nPagaré por Yape al ${displayPhone}. ¿Me confirman el pedido?`;
  const href = `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;

  async function sendOrder(event: React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (sending) return;
    const normalizedPhone = customerPhone.replace(/[\s()-]/g, '');
    if (customerName.trim().length < 2 || !/^(\+?51)?\d{9}$/.test(normalizedPhone)) {
      setOrderError('Ingresa tu nombre y un teléfono peruano de 9 dígitos para registrar el pedido.');
      return;
    }
    setSending(true);
    setOrderError('');
    const popup = window.open('', '_blank');
    try {
      const api = getApiBaseUrl();
      const response = await fetch(`${api}/api/v1/pedidos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: customerName.trim(),
          telefono: normalizedPhone,
          lineas: lines.map(line => ({ productoId: line.product.id, cantidad: line.quantity })),
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.message ?? 'No pudimos registrar el pedido. Revisa tu carrito e inténtalo nuevamente.');
      const orderMessage = `${message}\nCliente: ${customerName.trim()} · ${normalizedPhone}\nCódigo de pedido: ${result.codigo}`;
      const whatsappUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(orderMessage)}`;
      if (popup) {
        popup.opener = null;
        popup.location.href = whatsappUrl;
      } else {
        window.location.assign(whatsappUrl);
      }
    } catch (cause) {
      popup?.close();
      setOrderError(cause instanceof Error ? cause.message : 'No pudimos registrar el pedido.');
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="payment-modal" role="dialog" aria-modal="true" aria-labelledby="payment-title">
        <button className="modal-close" type="button" onClick={onClose} aria-label="Cerrar ventana de pago">×</button>
        <small className="eyebrow">UN PASO MÁS</small>
        <h2 id="payment-title">Coordina tu <em>pedido</em></h2>
        <p>Paga por Yape y envíanos el comprobante por WhatsApp.</p>
        <div className="total-row"><span>Total de tu pedido</span><b>S/ {total.toFixed(2)}</b></div>
        <div className="payment-form">
          <label>Nombre y apellido<input autoComplete="name" required value={customerName} onChange={event => setCustomerName(event.target.value)} placeholder="¿Cómo te llamas?" /></label>
          <label>Tu teléfono / WhatsApp<input autoComplete="tel" inputMode="tel" required value={customerPhone} onChange={event => setCustomerPhone(event.target.value)} placeholder="987 654 321" /></label>
        </div>
        <div className="wallet-number"><span>Billetera digital</span><b className="yape-badge">Yape</b></div>
        <div className="wallet-number"><span>Número para el pago</span><b>{displayPhone}</b></div>
        <p className="payment-hint">WhatsApp abrirá con el detalle de tu pedido para coordinar la entrega y el pago.</p>
        {orderError && <p className="payment-error" role="alert">{orderError}</p>}
        <a className={`whatsapp-button ${sending ? 'sending' : ''}`} href={href} target="_blank" rel="noreferrer" aria-busy={sending} onClick={sendOrder}>
          {sending ? 'Registrando pedido…' : 'Enviar pedido por WhatsApp'} <span aria-hidden="true">↗</span>
        </a>
      </section>
    </div>
  );
}
