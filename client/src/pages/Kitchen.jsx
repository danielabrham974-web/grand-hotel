import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { api } from "../api";
import { BASE } from "../config";

const NEXT = { RECEIVED: "PREPARING", PREPARING: "ON_THE_WAY", ON_THE_WAY: "DELIVERED" };
const LABEL = { PREPARING: "Start preparing", ON_THE_WAY: "Send to room", DELIVERED: "Mark delivered" };

export default function Kitchen() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");

  const load = () => api("/orders").then(setOrders).catch((e) => setError(e.message));

  useEffect(() => {
    load();
    const socket = io("http://localhost:5000");
    socket.on("order:new", load);
    socket.on("order:updated", load);
    return () => socket.disconnect();
  }, []);
  async function advance(o) {
    setError("");
    try {
      const updated = await api(`/orders/${o.id}/status`, "PATCH", { status: NEXT[o.status] });
      setOrders((list) => list.map((x) => (x.id === o.id ? { ...x, status: updated.status } : x)));
    } catch (e) {
      setError(e.message);
    }
  }

  const active = orders.filter((o) => o.status !== "DELIVERED");

  return (
    <div className="menu-page">
      <h2 className="section-title">Kitchen</h2>
      <p className="section-sub">Live orders. New orders appear automatically.</p>
      {error && <p className="error">{error}</p>}
      {active.length === 0 && <p className="section-sub" style={{ marginTop: 30 }}>No active orders.</p>}
      {active.map((o) => (
        <div className="menu-item" key={o.id}>
          <div>
            <h4>Order #{o.id} - Room {o.room?.number} ({o.user?.name})</h4>
            <p>{o.items.map((x) => `${x.quantity} x ${x.menuItem.name}`).join(", ")}</p>
            {o.notes && <p>Note: {o.notes}</p>}
          </div>
          <span className="badge">{o.status.replace(/_/g, " ")}</span>
          <button onClick={() => advance(o)}>{LABEL[NEXT[o.status]]}</button>
        </div>
      ))}
    </div>
  );
}