import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { api } from "../api";
import { BASE } from "../config";

const NEXT = { OPEN: "IN_PROGRESS", IN_PROGRESS: "DONE" };
const LABEL = { IN_PROGRESS: "Start", DONE: "Mark done" };

export default function Housekeeping() {
  const [list, setList] = useState([]);
  const [error, setError] = useState("");

  const load = () => api("/requests").then(setList).catch((e) => setError(e.message));

  useEffect(() => {
    load();
    const socket = io("http://localhost:5000");
    socket.on("request:new", load);
    socket.on("request:updated", load);
    return () => socket.disconnect();
  }, []);

  const active = list.filter((r) => r.status !== "DONE");

  return (
    <div className="menu-page">
      <h2 className="section-title">Housekeeping</h2>
      <p className="section-sub">Live guest requests</p>
      {error && <p className="error">{error}</p>}
      {active.length === 0 && <p className="section-sub" style={{ marginTop: 30 }}>No open requests.</p>}
      {active.map((r) => (
        <div className="menu-item" key={r.id}>
          <div>
            <h4>{r.type.replace(/_/g, " ")} - Room {r.room?.number} ({r.user?.name})</h4>
            {r.details && <p>{r.details}</p>}
          </div>
          <span className="badge">{r.status.replace("_", " ")}</span>
          <button onClick={() => api(`/requests/${r.id}/status`, "PATCH", { status: NEXT[r.status] }).catch((e) => setError(e.message))}>
            {LABEL[NEXT[r.status]]}
          </button>
        </div>
      ))}
    </div>
  );
}