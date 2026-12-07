import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api";
import { BASE } from "../config";

export default function RoomOrder() {
  const { number } = useParams();
  const [items, setItems] = useState([]);
  const [cart, setCart] = useState({});
  const [notes, setNotes] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const loggedIn = !!localStorage.getItem("token");

  useEffect(() => {
    api("/menu").then(setItems).catch((e) => setError(e.message));
  }, []);

  const change = (id, d) =>
    setCart((c) => {
      const q = Math.max(0, (c[id] || 0) + d);
      const n = { ...c, [id]: q };
      if (q === 0) delete n[id];
      return n;
    });

  const lines = items.filter((i) => cart[i.id]);
  const total = lines.reduce((s, i) => s + i.price * cart[i.id], 0);

  async function order() {
    setMsg("");
    setError("");
    try {
      const o = await api(`/orders/room/${number}`, "POST", {
        items: lines.map((i) => ({ menuItemId: i.id, quantity: cart[i.id] })),
        notes,
      });
      setMsg(`Order #${o.id} sent to room ${o.room.number}. Total ${o.total} ETB`);
      setCart({});
      setNotes("");
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="menu-page">
      <h2 className="section-title">Room {number}</h2>
      <p className="section-sub">Order food straight to your room</p>
      {!loggedIn && <p className="error">Please <Link to="/login">log in</Link> to order.</p>}
      {error && <p className="error">{error}</p>}
      {msg && <p className="success">{msg}</p>}

      <div className="menu-grid" style={{ marginTop: 24 }}>
        {items.map((i) => (
          <div className="menu-item" key={i.id}>
            <div>
              <h4>{i.name}</h4>
              <p>{i.description}</p>
            </div>
            <div className="menu-price">{i.price} ETB</div>
            <div className="qty">
              <button className="btn-outline" onClick={() => change(i.id, -1)}>-</button>
              <span>{cart[i.id] || 0}</span>
              <button onClick={() => change(i.id, 1)}>+</button>
            </div>
          </div>
        ))}
      </div>

      {lines.length > 0 && (
        <div className="cart">
          <h3>Your order</h3>
          {lines.map((i) => <p key={i.id}>{cart[i.id]} x {i.name} <b>{i.price * cart[i.id]} ETB</b></p>)}
          <input placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <p className="menu-price">Total: {total} ETB</p>
          <button onClick={order}>Order to room {number}</button>
        </div>
      )}
    </div>
  );
}