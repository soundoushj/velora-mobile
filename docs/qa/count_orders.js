const mongoose = require('/home/claude/src/velora-main/backend/node_modules/mongoose');
(async () => {
  await mongoose.connect('mongodb://127.0.0.1:27017/velora_dev');
  const c = mongoose.connection.collection('orders');
  const n = await c.countDocuments();
  const last = await c.find().sort({ createdAt: -1 }).limit(1).toArray();
  const p = await mongoose.connection.collection('products').findOne({ slug: process.argv[2] || 'dior-sauvage' });
  console.log(JSON.stringify({ orders: n, last: last[0] && { orderNumber: last[0].orderNumber, total: last[0].total, items: last[0].items.map(i => i.slug + 'x' + i.quantity), phone: last[0].customer.phone }, stock: p && p.stock }));
  await mongoose.disconnect();
})();
