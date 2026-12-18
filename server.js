const fs = require("fs");
const path = require("path");
const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

app.use(express.json({ limit: "2mb" }));

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readOrders() {
  ensureDataDir();
  if (!fs.existsSync(ORDERS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(ORDERS_FILE, "utf8"));
  } catch {
    return [];
  }
}

function writeOrders(orders) {
  ensureDataDir();
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), "utf8");
}

app.post("/api/orders", (req, res) => {
  const { customer, items, total, currency } = req.body || {};
  if (!customer || !customer.name || (!customer.phone && !customer.email)) {
    return res.status(400).json({ error: "Ingresa tu nombre y un teléfono o correo de contacto." });
  }
  if (!Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: "Agrega al menos un producto o sistema al pedido." });
  }

  const orders = readOrders();
  const orderId = "CM-" + String(1000 + orders.length + 1);
  const record = {
    orderId,
    createdAt: new Date().toISOString(),
    customer,
    items,
    total: Number(total) || 0,
    currency: currency || "MXN",
    status: "Pendiente"
  };
  orders.unshift(record);
  writeOrders(orders);
  res.json({ ok: true, order: record });
});

app.get("/api/orders", (_req, res) => {
  res.json({ orders: readOrders() });
});

app.patch("/api/orders/:orderId", (req, res) => {
  const { orderId } = req.params;
  const { status } = req.body || {};
  const orders = readOrders();
  const order = orders.find(o => o.orderId === orderId);
  if (!order) return res.status(404).json({ error: "Pedido no encontrado." });
  if (status) order.status = String(status);
  writeOrders(orders);
  res.json({ ok: true, order });
});

app.use("/data", (_req, res) => res.status(404).end());
app.use(express.static(ROOT_DIR, { extensions: ["html"] }));

app.get("/", (_req, res) => {
  res.sendFile(path.join(ROOT_DIR, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`CodeMaster server listening on http://0.0.0.0:${PORT}`);
});
