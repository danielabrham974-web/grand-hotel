import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { io } from "socket.io-client";
import { api } from "../api";
import { BASE } from "../config";

export default function Menu() {
  const { t, i18n } = useTranslation();
  const [items, setItems] = useState([]);
  const [fastingOnly, setFastingOnly] = useState(false);
  const [cart, setCart] = useState({});
  const [notes, setNotes] = useState("");
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const loggedIn = !!localStorage.getItem("token");

  function loadOrders() {
    if (loggedIn) api("/orders/mine").then(setOrders).catch(() => {});
  }

  useEffect(() => {
    api("/menu").then(setItems).catch((e) => setError(e.message));
    loadOrders();
  }, []);

  useEffect(() => {
    const socket = io("http://localhost:5000");
    socket.on("order:updated", ({ id, status }) => {
      setOrders((list) => list.map((o) => (o.id === id ? { ...o, status } : o)));
    });
    return () => socket.disconnect();
  }, []);

  const change = (id, delta) =>
    setCart((c) => {
      const qty = Math.max(0, (c[id] || 0) + delta);
      const next = { ...c, [id]: qty };
      if (qty === 0) delete next[id];
      return next;
    });

  const nameOf = (i) => (i18n.language === "am" && i.nameAm ? i.nameAm : i.name);
  const cartLines = items.filter((i) => cart[i.id]);
  const total = cartLines.reduce((sum, i) => sum + i.price * cart[i.id], 0);

  async function order() {
    setError("");
    setMessage("");
    if (!loggedIn) return setError("Please log in to order");
    try {
      const o = await api("/orders", "POST", {
        items: cartLines.map((i) => ({ menuItemId: i.id, quantity: cart[i.id] })),
        notes,
      });
      setMessage(`Order #${o.id} - Room ${o.room.number} - ${o.total} ETB`);
      setCart({});
      setNotes("");
      loadOrders();
    } catch (e) {
      setError(e.message);
    }
  }

  const shown = fastingOnly ? items.filter((i) => i.isFasting) : items;
  const categories = [...new Set(shown.map((i) => i.category))];

  return (
    <div className="menu-page">
      <h2 className="section-title">{t("menuTitle")}</h2>
      <p className="section-sub">{t("menuSub")}</p>

      <div className="menu-filter">
        <button className={!fastingOnly ? "" : "btn-outline"} onClick={() => setFastingOnly(false)}>{t("allDishes")}</button>
        <button className={fastingOnly ? "" : "btn-outline"} onClick={() => setFastingOnly(true)}>{t("fasting")}</button>
      </div>

      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}

      {categories.map((cat) => (
        <div key={cat}>
          <h3 className="menu-cat">{cat}</h3>
          <div className="menu-grid">
            {shown.filter((i) => i.category === cat).map((i) => (
              <div className="menu-item" key={i.id}>
                {i.image && <img src={i.image} alt={i.name} />}
                <div>
                  <h4>{nameOf(i)}</h4>
                  <p>{i.description}</p>
                  {i.isFasting && <span className="badge">{t("fasting")}</span>}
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
        </div>
      ))}

      {cartLines.length > 0 && (
        <div className="cart">
          <h3>{t("yourOrder")}</h3>
          {cartLines.map((i) => (
            <p key={i.id}>{cart[i.id]} x {nameOf(i)} <b>{i.price * cart[i.id]} ETB</b></p>
          ))}
          <input placeholder={t("notes")} value={notes} onChange={(e) => setNotes(e.target.value)} />
          <p className="menu-price">{t("total")}: {total} ETB</p>
          <button onClick={order}>{t("orderRoom")}</button>
        </div>
      )}

      {orders.length > 0 && (
        <>
          <h3 className="menu-cat">{t("myOrders")}</h3>
          {orders.map((o) => (
            <div className="menu-item" key={o.id}>
              <div>
                <h4>#{o.id} - {o.room?.number}</h4>
                <p>{o.items.map((x) => `${x.quantity} x ${x.menuItem.name}`).join(", ")}</p>
              </div>
              <span className="badge">{t(o.status)}</span>
              <div className="menu-price">{o.total} ETB</div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}