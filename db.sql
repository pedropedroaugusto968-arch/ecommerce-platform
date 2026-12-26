CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents > 0),
  stock INTEGER NOT NULL CHECK (stock >= 0)
);
CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  total_cents INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE order_items (
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  price_cents INTEGER NOT NULL,
  PRIMARY KEY (order_id, product_id)
);
INSERT INTO products (name, category, price_cents, stock) VALUES
  ('Teclado mecânico', 'Periféricos', 24990, 10),
  ('Mouse sem fio', 'Periféricos', 11990, 25),
  ('Monitor 24"', 'Monitores', 79900, 5),
  ('Headset USB', 'Áudio', 18900, 12),
  ('SSD 1 TB', 'Armazenamento', 42900, 8),
  ('Webcam Full HD', 'Periféricos', 15900, 0);
