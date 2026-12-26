import express from "express";
import pg from "pg";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL || "postgres://postgres:dev@localhost:5432/loja",
});
const app = express();
app.use(express.json({ limit: "10kb" }));

app.get("/api/products", async (_req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT * FROM products ORDER BY id");
    res.json(rows);
  } catch (e) { next(e); }
});

// O preço sempre vem do banco, nunca do navegador.
app.post("/api/orders", async (req, res, next) => {
  const items = req.body?.items;
  const valid = Array.isArray(items) && items.length > 0 && items.length <= 50 &&
    items.every((i) => Number.isInteger(i?.id) && Number.isInteger(i?.quantity) && i.quantity > 0 && i.quantity <= 99) &&
    new Set(items.map((i) => i.id)).size === items.length;
  if (!valid) return res.status(400).json({ error: "Carrinho inválido" });

  let client;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    const { rows: [order] } = await client.query("INSERT INTO orders (total_cents) VALUES (0) RETURNING id");
    let total = 0;
    for (const { id, quantity } of [...items].sort((a, b) => a.id - b.id)) {
      const { rows: [p] } = await client.query(
        "UPDATE products SET stock = stock - $2 WHERE id = $1 AND stock >= $2 RETURNING price_cents",
        [id, quantity]);
      if (!p) {
        await client.query("ROLLBACK");
        return res.status(409).json({ error: "Estoque insuficiente" });
      }
      await client.query("INSERT INTO order_items VALUES ($1, $2, $3, $4)", [order.id, id, quantity, p.price_cents]);
      total += p.price_cents * quantity;
    }
    await client.query("UPDATE orders SET total_cents = $2 WHERE id = $1", [order.id, total]);
    await client.query("COMMIT");
    res.status(201).json({ id: order.id, total_cents: total });
  } catch (e) {
    await client?.query("ROLLBACK").catch(() => {});
    next(e);
  } finally {
    client?.release();
  }
});

app.use(express.static("dist"));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Erro interno" });
});
app.listen(process.env.PORT || 3000, () => console.log("API pronta"));
