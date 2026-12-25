// Limite les commandes sans compte par adresse IP : chaque commande réserve du stock
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ORDERS = 20;
const ordersByIp = new Map();

setInterval(() => {
  const limit = Date.now() - WINDOW_MS;
  for (const [ip, times] of ordersByIp) {
    if (times[times.length - 1] < limit) ordersByIp.delete(ip);
  }
}, WINDOW_MS).unref();

module.exports = (req, res, next) => {
  if (req.user) return next();

  const now = Date.now();
  const recent = (ordersByIp.get(req.ip) || []).filter(time => time > now - WINDOW_MS);
  if (recent.length >= MAX_ORDERS) {
    return res.status(429).json({ error: 'Trop de commandes. Réessayez dans quelques minutes ou connectez-vous.' });
  }
  // Seules les commandes réussies comptent
  res.on('finish', () => {
    if (res.statusCode === 201) {
      ordersByIp.set(req.ip, [...(ordersByIp.get(req.ip) || []).filter(time => time > now - WINDOW_MS), now]);
    }
  });
  next();
};
