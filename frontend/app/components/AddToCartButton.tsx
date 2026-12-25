"use client";
import { useCart } from '../context/CartContext';
import { CartProduct } from '@/lib/cart';

// Bouton des cartes produit
export default function AddToCartButton({ product, outline = false }: { product: CartProduct; outline?: boolean }) {
  const { addToCart } = useCart();
  const className = `atc-btn ${outline ? 'atc-outline' : ''}`;

  if ((product.stock ?? 0) <= 0) {
    return <button type="button" disabled className={className}>Rupture de stock</button>;
  }
  return (
    <button type="button" className={className} onClick={() => addToCart(product)}>
      <i className="fas fa-shopping-basket"></i> Ajouter au panier
    </button>
  );
}
