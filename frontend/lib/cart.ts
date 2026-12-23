// Frais de livraison en DT (garder identique à backend/controllers/orderController.js)
export const SHIPPING_COST = 7;
export const MAX_QUANTITY = 99;

export interface CartProduct {
  _id: string;
  name: string;
  price: number;
  discount?: number;
  image?: string;
  stock?: number;
  flavors?: { _id: string; name: string }[];
}

export interface CartItem {
  key: string; // produit + goût
  _id: string;
  name: string;
  price: number; // prix unitaire final, remise incluse
  image?: string;
  stock: number;
  flavor?: string;
  quantity: number;
}

const round3 = (value: number) => Math.round(value * 1000) / 1000;

export const getUnitPrice = (product: { price: number; discount?: number }) =>
  round3((product.discount ?? 0) > 0 ? product.price * (1 - (product.discount ?? 0) / 100) : product.price);

export const formatPrice = (value: number) => `${value.toFixed(3)} DT`;

export const getCartKey = (productId: string, flavor?: string) => `${productId}:${flavor ?? ''}`;

export const getSubtotal = (cart: CartItem[]) =>
  round3(cart.reduce((sum, item) => sum + item.price * item.quantity, 0));

export const getOrderTotal = (cart: CartItem[]) => round3(getSubtotal(cart) + SHIPPING_COST);

// Le stock est partagé entre tous les goûts d'un même produit
export const getMaxQuantity = (cart: CartItem[], productId: string, key: string, stock: number) => {
  const usedByOtherFlavors = cart
    .filter(item => item._id === productId && item.key !== key)
    .reduce((sum, item) => sum + item.quantity, 0);
  return Math.max(0, Math.min(MAX_QUANTITY, stock - usedByOtherFlavors));
};

const isCartItem = (item: CartItem) =>
  typeof item?.key === 'string' &&
  typeof item._id === 'string' &&
  typeof item.name === 'string' &&
  typeof item.price === 'number' &&
  typeof item.stock === 'number' &&
  Number.isInteger(item.quantity) &&
  item.quantity > 0;

export const readCart = (): CartItem[] => {
  try {
    const saved = JSON.parse(localStorage.getItem('cart') ?? '[]');
    return Array.isArray(saved) ? saved.filter(isCartItem) : [];
  } catch {
    return [];
  }
};

// Met le panier à jour avec les prix et stocks actuels, et décrit ce qui a changé
export const reconcileCart = (cart: CartItem[], products: CartProduct[]) => {
  const items: CartItem[] = [];
  const notices: string[] = [];

  for (const item of cart) {
    const product = products.find(p => p._id === item._id);
    const flavors = product?.flavors ?? [];
    const flavorOk = flavors.length === 0 ? !item.flavor : flavors.some(f => f.name === item.flavor);
    const stock = product?.stock ?? 0;
    const max = product && flavorOk ? getMaxQuantity(items, item._id, item.key, stock) : 0;

    if (!product || max === 0) {
      notices.push(`« ${item.name} » n'est plus disponible et a été retiré du panier.`);
      continue;
    }

    const price = getUnitPrice(product);
    const quantity = Math.min(item.quantity, max);
    if (price !== item.price) notices.push(`Le prix de « ${product.name} » est maintenant de ${formatPrice(price)}.`);
    if (quantity !== item.quantity) notices.push(`Quantité de « ${product.name} » limitée à ${quantity} (stock disponible).`);
    items.push({ ...item, name: product.name, image: product.image, price, stock, quantity });
  }

  return { items, notices };
};

// Nom affiché d'une ligne de commande, même si le produit a été supprimé depuis
export const getOrderItemName = (item: { product?: { name?: string } | null; name?: string; flavor?: string }) => {
  const name = item.product?.name || item.name || 'Produit supprimé';
  return item.flavor ? `${name} (${item.flavor})` : name;
};
