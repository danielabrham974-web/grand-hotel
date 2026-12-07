import { useState } from "react";
import { api } from "../api";
import { BASE } from "../config";

export default function Reception() {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function checkIn() {
    setMsg("");
    setError("");
    try {
      const r = await api("/bookings/checkin", "POST", { code });
      setMsg(r.message);
      setCode("");
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="form">
      <h2>Reception check-in</h2>
      {error && <p className="error">{error}</p>}
      {msg && <p className="success">{msg}</p>}
      <input placeholder="Booking code (e.g. GH-1A2B3C4D)" value={code} onChange={(e) => setCode(e.target.value)} />
      <button onClick={checkIn}>Check in</button>
    </div>
  );
}