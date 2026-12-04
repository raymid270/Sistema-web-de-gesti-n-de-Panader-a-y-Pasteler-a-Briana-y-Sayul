import { useState } from 'react';
import type { CartLine } from '../hooks/use-cart';
import { PaymentModal } from './payment-modal';

export function CartDrawer({ lines, total, count, whatsapp = '51918304067' }: { lines: CartLine[]; total: number; count: number; whatsapp?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        className="cart-bar"
        type="button"
        disabled={!count}
        onClick={() => setOpen(true)}
        aria-label={`Ver pedido: ${count} productos, total S/ ${total.toFixed(2)}`}
      >
        <span><span aria-hidden="true">▱</span> Tu pedido · {count} {count === 1 ? 'producto' : 'productos'}</span>
        <b>S/ {total.toFixed(2)}</b>
        <strong>Continuar <span aria-hidden="true">→</span></strong>
      </button>
      {open && <PaymentModal lines={lines} total={total} whatsapp={whatsapp} onClose={() => setOpen(false)} />}
    </>
  );
}
