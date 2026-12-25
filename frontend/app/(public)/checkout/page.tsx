"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { API_URL, getImageUrl } from '@/lib/api';
import { formatPrice, getOrderTotal } from '@/lib/cart';
import { setLoginRedirect } from '@/lib/loginRedirect';
import { useCart } from '../../context/CartContext';
import CartNotices from '../../components/CartNotices';
import OrderSummary from '../../components/OrderSummary';

const card: React.CSSProperties = { background: 'white', border: '1px solid #fce7f3', borderRadius: '18px', padding: '24px' };
const sectionTitle: React.CSSProperties = { fontSize: '18px', fontWeight: 700, color: '#1e293b', marginBottom: '18px' };

const fields = [
  { name: 'fullName', label: 'Nom et prénom', col: 'col-md-6', autoComplete: 'name', type: 'text' },
  { name: 'phone', label: 'Téléphone', col: 'col-md-6', autoComplete: 'tel', type: 'tel', pattern: '(\\+216|00216)?[\\s.\\-]*[2-9]([\\s.\\-]*[0-9]){7}', title: 'Numéro tunisien à 8 chiffres' },
  { name: 'address', label: 'Adresse', col: 'col-12', autoComplete: 'street-address', type: 'text' },
  { name: 'city', label: 'Ville', col: 'col-md-6', autoComplete: 'address-level2', type: 'text' },
  { name: 'postalCode', label: 'Code postal', col: 'col-md-6', autoComplete: 'postal-code', type: 'text', pattern: '[0-9]{4}', title: 'Code postal à 4 chiffres' }
] as const;

type FormData = Record<(typeof fields)[number]['name'], string>;

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, ready, clearCart, refreshCart } = useCart();
  const [form, setForm] = useState<FormData>({ fullName: '', phone: '', address: '', city: '', postalCode: '' });
  const [isGuest, setIsGuest] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notices, setNotices] = useState<string[]>([]);

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      setIsGuest(true);
      return;
    }
    try {
      const user = JSON.parse(localStorage.getItem('user') ?? 'null');
      if (user?.name) setForm(prev => ({ ...prev, fullName: prev.fullName || user.name }));
    } catch {
      // Pas de pré-remplissage si les données sont invalides
    }
  }, []);

  useEffect(() => {
    if (ready) refreshCart().then(setNotices);
  }, [ready, refreshCart]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    setNotices([]);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
        body: JSON.stringify({
          items: cart.map(item => ({ product: item._id, quantity: item.quantity })),
          shippingAddress: form,
          expectedTotal: getOrderTotal(cart)
        })
      });
      const data = await res.json();

      if (res.ok) {
        // submitting reste à true : évite d'afficher "panier vide" pendant la redirection
        sessionStorage.setItem('lastOrder', JSON.stringify(data));
        clearCart();
        router.push(`/order-success?id=${data._id}&ref=${data._id.slice(-8).toUpperCase()}`);
        return;
      }
      if (res.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setIsGuest(true);
        setError('Votre session a expiré. Reconnectez-vous, ou confirmez à nouveau pour commander sans compte.');
      } else {
        setError(data.error || 'Impossible de passer la commande');
      }
      if (res.status === 409) setNotices(await refreshCart());
    } catch {
      setError('Problème de connexion. La commande a peut-être été enregistrée : contactez-nous avant de réessayer.');
    }
    setSubmitting(false);
  };

  if (!ready || (submitting && cart.length === 0)) {
    return (
      <div style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner-border" style={{ color: '#ec4899' }} role="status"><span className="visually-hidden">Chargement...</span></div>
      </div>
    );
  }

  return (
    <div style={{ background: '#fafafa', minHeight: '70vh', padding: '40px 0 70px' }}>
      <div className="container">
        <h1 style={{ fontSize: '30px', fontWeight: 700, color: '#1e293b', marginBottom: '24px' }}>Finaliser ma commande</h1>
        <CartNotices notices={notices} />

        {cart.length === 0 ? (
          <div style={{ ...card, textAlign: 'center', padding: '60px 20px' }}>
            <p style={{ color: '#64748b', marginBottom: '24px' }}>Votre panier est vide</p>
            <Link href="/shop" className="atc-btn" style={{ width: 'auto', display: 'inline-flex', padding: '14px 28px' }}>Découvrir nos produits</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="row g-4">
            <div className="col-lg-7">
              {isGuest && (
                <div style={{ ...card, padding: '16px 24px', marginBottom: '20px', fontSize: '14px', color: '#475569' }}>
                  Vous commandez sans compte.{' '}
                  <Link href="/login" onClick={() => setLoginRedirect('/checkout')} style={{ color: '#db2777', fontWeight: 700 }}>Connectez-vous</Link>
                  {' '}ou{' '}
                  <Link href="/register" onClick={() => setLoginRedirect('/checkout')} style={{ color: '#db2777', fontWeight: 700 }}>créez un compte</Link>
                  {' '}pour suivre cette commande dans « Mes commandes ».
                </div>
              )}
              <div style={{ ...card, marginBottom: '20px' }}>
                <h2 style={sectionTitle}>Adresse de livraison</h2>
                <div className="row g-3">
                  {fields.map(({ name, label, col, ...input }) => (
                    <div key={name} className={col}>
                      <label htmlFor={name} style={{ fontSize: '13px', fontWeight: 600, color: '#475569', marginBottom: '6px' }}>{label}</label>
                      <input
                        {...input}
                        id={name}
                        name={name}
                        required
                        maxLength={300}
                        value={form[name]}
                        onChange={e => setForm(prev => ({ ...prev, [name]: e.target.value }))}
                        className="form-control"
                        style={{ padding: '12px 14px', borderRadius: '10px', fontSize: '16px' }}
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div style={card}>
                <h2 style={sectionTitle}>Paiement</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', border: '2px solid #ec4899', borderRadius: '12px', background: '#fdf2f8' }}>
                  <i className="fas fa-money-bill-wave" style={{ color: '#ec4899', fontSize: '20px' }}></i>
                  <div>
                    <div style={{ fontWeight: 700, color: '#1e293b' }}>Paiement à la livraison</div>
                    <div style={{ fontSize: '13px', color: '#64748b' }}>En espèces, à la réception de votre commande</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-lg-5">
              <div style={card}>
                <h2 style={sectionTitle}>Votre commande</h2>
                {cart.map(item => (
                  <div key={item._id} style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
                    <img src={getImageUrl(item.image)} alt="" style={{ width: '52px', height: '52px', borderRadius: '10px', objectFit: 'cover' }} />
                    <div style={{ flex: 1, minWidth: 0, fontSize: '14px', color: '#1e293b' }}>
                      {item.name} × {item.quantity}
                    </div>
                    <strong style={{ fontSize: '14px', whiteSpace: 'nowrap' }}>{formatPrice(item.price * item.quantity)}</strong>
                  </div>
                ))}
                <div style={{ borderTop: '1px solid #fce7f3', margin: '16px 0' }} />
                <OrderSummary cart={cart} />
                {error && <div role="alert" style={{ background: '#fee2e2', color: '#b91c1c', borderRadius: '10px', padding: '12px 14px', fontSize: '14px', marginBottom: '14px' }}>{error}</div>}
                <button type="submit" className="atc-btn" disabled={submitting} style={{ padding: '15px', fontSize: '15px' }}>
                  {submitting ? 'Envoi en cours...' : 'Confirmer la commande'}
                </button>
                <Link href="/cart" style={{ display: 'block', textAlign: 'center', marginTop: '14px', color: '#64748b', fontSize: '14px' }}>Modifier mon panier</Link>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
