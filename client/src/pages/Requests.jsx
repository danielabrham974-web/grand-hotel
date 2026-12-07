import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { api } from "../api";
import { BASE } from "../config";

const TYPES = [
  ["TOWELS", "Extra towels"],
  ["CLEANING", "Room cleaning"],
  ["LATE_CHECKOUT", "Late checkout"],
  ["MAINTENANCE", "Report a problem"],
  ["DO_NOT_DISTURB", "Do not disturb"],
];

export default function Requests() {
  const [list, setList] = useState([]);
  const [details, setDetails] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const load = () => api("/requests/mine").then(setList).catch((e) => setError(e.message));

  useEffect(() => {
    load();
    const socket = io("http://localhost:5000");
    socket.on("request:updated", ({ id, status }) =>
      setList((l) => l.map((r) => (r.id === id ? { ...r, status } : r)))
    );
    return () => socket.disconnect();
  }, []);

  async function send(type) {
    setMsg("");
    setError("");
    try {
      await api("/requests", "POST", { type, details });
      setMsg("Request sent to our team");
      setDetails("");
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="menu-page">
      <h2 className="section-title">Guest Services</h2>
      <p className="section-sub">Tell us what you need and we will take care of it</p>
      {error && <p className="error">{error}</p>}
      {msg && <p className="success">{msg}</p>}

      <div className="cart">
        <input placeholder="Details (optional, e.g. the shower is leaking)" value={details} onChange={(e) => setDetails(e.target.value)} />
        <div className="actions" style={{ flexWrap: "wrap" }}>
          {TYPES.map(([key, label]) => (
            <button key={key} onClick={() => send(key)}>{label}</button>
          ))}
        </div>
      </div>

      {list.length > 0 && <h3 className="menu-cat">My requests</h3>}
      {list.map((r) => (
        <div className="menu-item" key={r.id}>
          <div>
            <h4>{r.type.replace(/_/g, " ")} - Room {r.room?.number}</h4>
            {r.details && <p>{r.details}</p>}
          </div>
          <span className="badge">{r.status.replace("_", " ")}</span>
        </div>
      ))}
    </div>
  );
}