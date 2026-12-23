"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getImageUrl } from '@/lib/api';
import { formatPrice, getMaxQuantity } from '@/lib/cart';
import { useCart } from '../../context/CartContext';
import CartNotices from '../../components/CartNotices';
import OrderSummary from '../../components/OrderSummary';
import QuantitySelector from '../../components/QuantitySelector';

const card: React.CSSProperties = { background: 'white', border: '1px solid #fce7f3', borderRadius: '18px', padding: '20px' };

export default function CartPage() {
  const { cart, ready, cartCount, updateQuantity, removeFromCart, refreshCart } = useCart();
  const [notices, setNotices] = useState<string[]>([]);

  useEffect(() => {
    if (ready) refreshCart().then(setNotices);
  }, [ready, refreshCart]);

  return (
    <div style={{ background: '#fafafa', minHeight: '70vh', padding: '40px 0 70px' }}>
      <div className="container">
        <h1 style={{ fontSize: '30px', fontWeight: 700, color: '#1e293b', marginBottom: '24px' }}>
          Mon panier {cartCount > 0 && <span style={{ fontSize: '16px', color: '#94a3b8' }}>({cartCount} article{cartCount > 1 ? 's' : ''})</span>}
        </h1>
        <CartNotices notices={notices} />

        {!ready ? null : cart.length === 0 ? (
          <div style={{ ...card, textAlign: 'center', padding: '60px 20px' }}>
            <i className="fas fa-shopping-basket" style={{ fontSize: '48px', color: '#f9a8d4' }}></i>
            <p style={{ color: '#64748b', margin: '18px 0 24px' }}>Votre panier est vide</p>
            <Link href="/shop" className="atc-btn" style={{ width: 'auto', display: 'inline-flex', padding: '14px 28px' }}>Découvrir nos produits</Link>
          </div>
        ) : (
          <div className="row g-4">
            <div className="col-lg-8">
              {cart.map(item => (
                <div key={item.key} style={{ ...card, display: 'flex', gap: '16px', marginBottom: '14px' }}>
                  <Link href={`/product/${item._id}`} style={{ flexShrink: 0 }}>
                    <img src={getImageUrl(item.image)} alt={item.name} style={{ width: '92px', height: '92px', borderRadius: '12px', objectFit: 'cover' }} />
                  </Link>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                      <Link href={`/product/${item._id}`} style={{ fontSize: '16px', fontWeight: 600, color: '#1e293b', textDecoration: 'none' }}>{item.name}</Link>
                      <button type="button" onClick={() => removeFromCart(item.key)} aria-label={`Retirer ${item.name}`} style={{ border: 'none', background: 'none', color: '#dc2626', cursor: 'pointer', alignSelf: 'flex-start' }}>
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </div>
                    {item.flavor && <div style={{ fontSize: '13px', color: '#64748b' }}>Goût : {item.flavor}</div>}
                    <div style={{ fontSize: '13px', color: '#64748b', marginBottom: '10px' }}>{formatPrice(item.price)} l&apos;unité</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                      <QuantitySelector
                        value={item.quantity}
                        max={getMaxQuantity(cart, item._id, item.key, item.stock)}
                        onChange={quantity => updateQuantity(item.key, quantity)}
                      />
                      <strong style={{ fontSize: '17px', color: '#db2777' }}>{formatPrice(item.price * item.quantity)}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="col-lg-4">
              <div style={card}>
                <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#1e293b', marginBottom: '18px' }}>Résumé</h2>
                <OrderSummary cart={cart} />
                <Link href="/checkout" className="atc-btn" style={{ padding: '15px' }}>Passer la commande</Link>
                <Link href="/shop" style={{ display: 'block', textAlign: 'center', marginTop: '14px', color: '#64748b', fontSize: '14px' }}>Continuer mes achats</Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
