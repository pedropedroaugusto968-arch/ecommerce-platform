import { useEffect, useState } from "react";

const money = (c) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

async function api(url, options) {
  const r = await fetch(url, options);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Falha na comunicação");
  return data;
}

function savedCart() {
  try { return JSON.parse(localStorage.getItem("cart")) || {}; } catch { return {}; }
}

export default function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState(savedCart);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const load = () => api("/api/products").then(setProducts).catch((e) => setMessage(e.message));
  useEffect(() => { load(); }, []);
  useEffect(() => { localStorage.setItem("cart", JSON.stringify(cart)); }, [cart]);

  const lines = products.filter((p) => cart[p.id]).map((p) => ({ ...p, quantity: cart[p.id] }));
  const total = lines.reduce((s, l) => s + l.price_cents * l.quantity, 0);
  const visible = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) && (!category || p.category === category));

  function change(id, delta) {
    setCart((current) => {
      const next = { ...current, [id]: (current[id] || 0) + delta };
      if (next[id] <= 0) delete next[id];
      return next;
    });
  }

  async function checkout() {
    setSending(true);
    try {
      const order = await api("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: lines.map(({ id, quantity }) => ({ id, quantity })) }),
      });
      setCart({});
      setMessage(`Pedido #${order.id} criado: ${money(order.total_cents)}`);
      await load();
    } catch (e) {
      setMessage(e.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <header><h1>APEX Store</h1><span>{lines.reduce((s, l) => s + l.quantity, 0)} itens</span></header>
      <main>
        <section>
          <div className="filters">
            <input aria-label="Buscar" placeholder="Buscar produto" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select aria-label="Categoria" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Todas</option>
              {[...new Set(products.map((p) => p.category))].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="grid">
            {visible.map((p) => (
              <article key={p.id}>
                <small>{p.category}</small>
                <h2>{p.name}</h2>
                <strong>{money(p.price_cents)}</strong>
                <button disabled={(cart[p.id] || 0) >= Math.min(p.stock, 99)} onClick={() => change(p.id, 1)}>
                  {p.stock ? "Adicionar" : "Esgotado"}
                </button>
              </article>
            ))}
          </div>
        </section>
        <aside>
          <h2>Carrinho</h2>
          {!lines.length && <p>Seu carrinho está vazio.</p>}
          {lines.map((l) => (
            <div className="line" key={l.id}>
              <span>{l.quantity}× {l.name}</span>
              <button aria-label={`Remover um ${l.name}`} onClick={() => change(l.id, -1)}>−</button>
            </div>
          ))}
          <p><strong>Total: {money(total)}</strong></p>
          <button disabled={!lines.length || sending} onClick={checkout}>{sending ? "Enviando..." : "Finalizar pedido"}</button>
          <p role="status">{message}</p>
        </aside>
      </main>
    </>
  );
}
