"use client";
import Link from 'next/link';
import { useCart } from '../context/CartContext';
import { CartProduct } from '@/lib/cart';

// Bouton des cartes produit. S'il y a des goûts, le choix se fait sur la page du produit.
export default function AddToCartButton({ product, outline = false }: { product: CartProduct; outline?: boolean }) {
  const { addToCart } = useCart();
  const className = `atc-btn ${outline ? 'atc-outline' : ''}`;

  if ((product.stock ?? 0) <= 0) {
    return <button type="button" disabled className={className}>Rupture de stock</button>;
  }
  if ((product.flavors?.length ?? 0) > 0) {
    return (
      <Link href={`/product/${product._id}`} className={className}>
        <i className="fas fa-ice-cream"></i> Choisir le goût
      </Link>
    );
  }
  return (
    <button type="button" className={className} onClick={() => addToCart(product)}>
      <i className="fas fa-shopping-basket"></i> Ajouter au panier
    </button>
  );
}
