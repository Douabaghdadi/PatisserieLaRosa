"use client";
import Link from 'next/link';
import { getImageUrl } from '@/lib/api';
import { formatPrice, getMaxQuantity, getSubtotal } from '@/lib/cart';
import { useCart } from '../context/CartContext';
import QuantitySelector from './QuantitySelector';

const linkStyle: React.CSSProperties = {
  flex: 1,
  padding: '13px',
  borderRadius: '12px',
  textAlign: 'center',
  textDecoration: 'none',
  fontSize: '14px',
  fontWeight: 700,
  border: '2px solid #ec4899'
};

export default function CartSidebar() {
  const { cart, cartCount, removeFromCart, updateQuantity, showCartSidebar, setShowCartSidebar } = useCart();
  const close = () => setShowCartSidebar(false);

  if (!showCartSidebar) return null;

  return (
    <>
      <div onClick={close} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9998 }} />

      <div role="dialog" aria-label="Mon panier" style={{
        position: 'fixed', top: 0, right: 0, bottom: 0, width: '380px', maxWidth: '92vw',
        background: 'white', zIndex: 9999, display: 'flex', flexDirection: 'column',
        boxShadow: '-10px 0 40px rgba(0,0,0,0.15)'
      }}>
        <div style={{ padding: '18px 20px', background: 'linear-gradient(135deg, #ec4899 0%, #db2777 100%)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ color: 'white', fontSize: '17px', fontWeight: 700 }}>
            <i className="fas fa-shopping-basket" style={{ marginRight: '10px' }}></i>
            Mon panier ({cartCount})
          </div>
          <button type="button" onClick={close} aria-label="Fermer le panier" style={{ width: '34px', height: '34px', borderRadius: '8px', border: 'none', background: 'rgba(255,255,255,0.2)', color: 'white', cursor: 'pointer' }}>
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '16px', background: '#fafafa' }}>
          {cart.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px' }}>
              <i className="fas fa-shopping-basket" style={{ fontSize: '40px', color: '#f9a8d4' }}></i>
              <p style={{ color: '#64748b', margin: '16px 0 20px' }}>Votre panier est vide</p>
              <Link href="/shop" onClick={close} style={{ ...linkStyle, display: 'inline-block', padding: '12px 24px', background: '#ec4899', color: 'white' }}>
                Voir la boutique
              </Link>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.key} style={{ display: 'flex', gap: '12px', padding: '12px', marginBottom: '10px', background: 'white', borderRadius: '14px', border: '1px solid #fce7f3' }}>
                <img src={getImageUrl(item.image)} alt={item.name} style={{ width: '72px', height: '72px', borderRadius: '10px', objectFit: 'cover', flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#1e293b', lineHeight: 1.3 }}>{item.name}</div>
                  {item.flavor && <div style={{ fontSize: '12px', color: '#64748b' }}>Goût : {item.flavor}</div>}
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#db2777', margin: '4px 0 8px' }}>{formatPrice(item.price)}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <QuantitySelector
                      size={26}
                      value={item.quantity}
                      max={getMaxQuantity(cart, item._id, item.key, item.stock)}
                      onChange={quantity => updateQuantity(item.key, quantity)}
                    />
                    <button type="button" onClick={() => removeFromCart(item.key)} aria-label={`Retirer ${item.name}`} style={{ width: '32px', height: '32px', borderRadius: '8px', border: 'none', background: '#fee2e2', color: '#dc2626', cursor: 'pointer' }}>
                      <i className="fas fa-trash-alt" style={{ fontSize: '12px' }}></i>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div style={{ padding: '16px', borderTop: '1px solid #fce7f3' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ color: '#475569', fontWeight: 600 }}>Sous-total</span>
              <span style={{ fontSize: '20px', fontWeight: 800, color: '#db2777' }}>{formatPrice(getSubtotal(cart))}</span>
            </div>
            <p style={{ fontSize: '12px', color: '#94a3b8', margin: '2px 0 14px' }}>Livraison calculée à l&apos;étape suivante</p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <Link href="/cart" onClick={close} style={{ ...linkStyle, background: 'white', color: '#ec4899' }}>Voir le panier</Link>
              <Link href="/checkout" onClick={close} style={{ ...linkStyle, background: '#ec4899', color: 'white' }}>Commander</Link>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
