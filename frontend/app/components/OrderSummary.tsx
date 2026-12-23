import { CartItem, SHIPPING_COST, formatPrice, getOrderTotal, getSubtotal } from '@/lib/cart';

const row: React.CSSProperties = { display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '14px', color: '#475569' };

export default function OrderSummary({ cart }: { cart: CartItem[] }) {
  return (
    <div>
      <div style={row}><span>Sous-total</span><strong>{formatPrice(getSubtotal(cart))}</strong></div>
      <div style={row}><span>Livraison</span><strong>{formatPrice(SHIPPING_COST)}</strong></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderTop: '1px solid #fce7f3', paddingTop: '14px', marginBottom: '18px' }}>
        <span style={{ fontWeight: 700, color: '#1e293b' }}>Total</span>
        <span style={{ fontSize: '24px', fontWeight: 800, color: '#db2777' }}>{formatPrice(getOrderTotal(cart))}</span>
      </div>
    </div>
  );
}
