const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Absent pour une commande sans compte
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String }, // Copie du nom, au cas où le produit serait supprimé
    flavor: { type: String }, // Seulement pour d'anciennes commandes
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true }
  }],
  shippingCost: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },
  shippingAddress: {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    postalCode: { type: String, required: true }
  },
  status: { type: String, enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'], default: 'pending' },
  // true si le stock a été décompté à la création (à remettre en cas d'annulation)
  stockReserved: { type: Boolean, default: false },
  paymentMethod: { type: String, enum: ['cash', 'card'], default: 'cash' },
  paymentStatus: { type: String, enum: ['not_initiated', 'pending', 'paid', 'failed'], default: 'not_initiated' },
  paymeeToken: { type: String },
  paymeeTransactionId: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', orderSchema);
