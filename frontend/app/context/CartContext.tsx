"use client";
import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { API_URL } from '@/lib/api';
import { CartItem, CartProduct, getCartKey, getMaxQuantity, getUnitPrice, readCart, reconcileCart } from '@/lib/cart';

interface CartContextType {
  cart: CartItem[];
  ready: boolean; // false tant que le panier n'est pas lu depuis le navigateur
  cartCount: number;
  addToCart: (product: CartProduct, quantity?: number, flavor?: string) => void;
  removeFromCart: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  refreshCart: () => Promise<string[]>;
  showCartSidebar: boolean;
  setShowCartSidebar: (show: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [showCartSidebar, setShowCartSidebar] = useState(false);

  // Lu après le montage pour que le rendu serveur et client soient identiques
  useEffect(() => {
    setCart(readCart());
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart, ready]);

  const addToCart = (product: CartProduct, quantity = 1, flavor?: string) => {
    const key = getCartKey(product._id, flavor);
    const stock = product.stock ?? 0;
    setCart(prev => {
      const existing = prev.find(item => item.key === key);
      const max = getMaxQuantity(prev, product._id, key, stock);
      const newQuantity = Math.min((existing?.quantity ?? 0) + quantity, max);
      if (newQuantity <= 0) return prev;
      const item: CartItem = {
        key,
        _id: product._id,
        name: product.name,
        price: getUnitPrice(product),
        image: product.image,
        stock,
        flavor,
        quantity: newQuantity
      };
      return existing ? prev.map(i => (i.key === key ? item : i)) : [...prev, item];
    });
    setShowCartSidebar(true);
  };

  const removeFromCart = (key: string) => setCart(prev => prev.filter(item => item.key !== key));

  const updateQuantity = (key: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(key);
      return;
    }
    setCart(prev =>
      prev.map(item =>
        item.key === key
          ? { ...item, quantity: Math.min(quantity, getMaxQuantity(prev, item._id, key, item.stock)) }
          : item
      )
    );
  };

  const clearCart = () => setCart([]);

  const refreshCart = useCallback(async () => {
    if (readCart().length === 0) return [];
    try {
      const res = await fetch(`${API_URL}/products`);
      if (!res.ok) return [];
      const products: CartProduct[] = await res.json();
      const { items, notices } = reconcileCart(readCart(), products);
      setCart(items);
      return notices;
    } catch {
      return []; // Le serveur revérifie de toute façon prix et stock à la commande
    }
  }, []);

  const cartCount = cart.reduce((count, item) => count + item.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, ready, cartCount, addToCart, removeFromCart, updateQuantity, clearCart, refreshCart, showCartSidebar, setShowCartSidebar }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};
