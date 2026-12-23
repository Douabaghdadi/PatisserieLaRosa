const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');

// Frais de livraison en DT (garder identique à frontend/lib/cart.ts)
const SHIPPING_COST = 7;
const MAX_QUANTITY = 99;
const MAX_LINES = 50;

class OrderError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const round3 = (value) => Math.round(value * 1000) / 1000;

const getUnitPrice = (product) =>
  round3(product.discount > 0 ? product.price * (1 - product.discount / 100) : product.price);

const parseAddress = (input) => {
  const text = (value) => (typeof value === 'string' ? value.trim().slice(0, 300) : '');
  const address = {
    fullName: text(input?.fullName),
    phone: text(input?.phone).replace(/[\s.-]/g, ''),
    address: text(input?.address),
    city: text(input?.city),
    postalCode: text(input?.postalCode)
  };
  if (!address.fullName || !address.address || !address.city) {
    throw new OrderError(400, 'Veuillez remplir tous les champs de livraison');
  }
  if (!/^(\+216|00216)?[2-9]\d{7}$/.test(address.phone)) {
    throw new OrderError(400, 'Numéro de téléphone invalide');
  }
  if (!/^\d{4}$/.test(address.postalCode)) {
    throw new OrderError(400, 'Code postal invalide');
  }
  return address;
};

// Construit les lignes à partir de la base : le prix envoyé par le client n'est jamais utilisé
const buildItems = async (rawItems) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new OrderError(400, 'Votre panier est vide');
  }
  if (rawItems.length > MAX_LINES) {
    throw new OrderError(400, 'Trop d\'articles dans le panier');
  }
  for (const item of rawItems) {
    if (typeof item?.product !== 'string' || !mongoose.isValidObjectId(item.product)) {
      throw new OrderError(400, 'Produit invalide');
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QUANTITY) {
      throw new OrderError(400, 'Quantité invalide');
    }
  }

  const products = await Product.find({ _id: { $in: rawItems.map(item => item.product) } }).populate('flavors');
  const byId = new Map(products.map(product => [product.id, product]));

  return rawItems.map(({ product: productId, quantity, flavor }) => {
    const product = byId.get(productId);
    if (!product) throw new OrderError(409, 'Un produit de votre panier n\'est plus disponible');

    const flavorNames = product.flavors.map(f => f.name);
    if (flavorNames.length > 0 && !flavorNames.includes(flavor)) {
      throw new OrderError(409, `Veuillez choisir un goût disponible pour « ${product.name} »`);
    }
    return {
      product: product._id,
      name: product.name,
      flavor: flavorNames.length > 0 ? flavor : undefined,
      quantity,
      price: getUnitPrice(product)
    };
  });
};

const restoreStock = (lines) =>
  Promise.all(lines.map(({ product, quantity }) =>
    Product.updateOne({ _id: product }, { $inc: { stock: quantity } })
  ));

// Décompte atomique : deux clients ne peuvent pas acheter la même dernière pièce
const reserveStock = async (items) => {
  const reserved = [];
  try {
    for (const item of items) {
      const result = await Product.updateOne(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } }
      );
      if (result.modifiedCount === 0) {
        throw new OrderError(409, `Stock insuffisant pour « ${item.name} »`);
      }
      reserved.push(item);
    }
  } catch (error) {
    await restoreStock(reserved);
    throw error;
  }
};

exports.createOrder = async (req, res) => {
  try {
    const shippingAddress = parseAddress(req.body?.shippingAddress);
    const items = await buildItems(req.body?.items);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const totalAmount = round3(subtotal + SHIPPING_COST);

    // Le client doit toujours payer le montant qu'il a vu à l'écran
    const { expectedTotal } = req.body;
    if (typeof expectedTotal !== 'number' || Math.abs(expectedTotal - totalAmount) > 0.0005) {
      throw new OrderError(409, 'Les prix ont changé. Vérifiez le nouveau total avant de confirmer.');
    }

    await reserveStock(items);
    let order;
    try {
      order = await Order.create({
        user: req.user._id,
        items,
        shippingCost: SHIPPING_COST,
        totalAmount,
        shippingAddress,
        stockReserved: true,
        paymentMethod: 'cash'
      });
    } catch (error) {
      await restoreStock(items);
      throw error;
    }

    await order.populate('items.product');
    res.status(201).json(order);
  } catch (error) {
    if (error instanceof OrderError) {
      return res.status(error.status).json({ error: error.message });
    }
    console.error('Erreur création commande:', error);
    res.status(500).json({ error: 'Erreur serveur lors de la création de la commande' });
  }
};

exports.getOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .populate('items.product')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user.id })
      .populate('items.product');
    if (!order) return res.status(404).json({ error: 'Commande non trouvée' });
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('user', 'name email')
      .populate('items.product')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!Order.schema.path('status').enumValues.includes(status)) {
      return res.status(400).json({ error: 'Statut invalide' });
    }

    // Une commande annulée est définitive : son stock a déjà été remis en vente
    const previous = await Order.findOneAndUpdate(
      { _id: req.params.id, status: { $ne: 'cancelled' } },
      { status }
    );
    if (!previous) {
      const exists = await Order.exists({ _id: req.params.id });
      return exists
        ? res.status(400).json({ error: 'Une commande annulée ne peut plus être modifiée' })
        : res.status(404).json({ error: 'Commande non trouvée' });
    }

    if (status === 'cancelled' && previous.stockReserved) {
      await restoreStock(previous.items);
    }

    const order = await Order.findById(req.params.id)
      .populate('user', 'name email')
      .populate('items.product');
    res.json(order);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
