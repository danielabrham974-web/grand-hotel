import { useEffect, useState } from "react";
import { api } from "../api";
import { BASE } from "../config";

function Section({ title, fields, onSubmit, button }) {
  const [vals, setVals] = useState({});
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function submit() {
    setMsg("");
    setError("");
    try {
      await onSubmit(vals);
      setMsg("Saved");
      setVals({});
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="cart" style={{ marginBottom: 24 }}>
      <h3>{title}</h3>
      {fields.map(([key, label, type]) =>
        type === "fasting" ? (
          <select key={key} value={vals[key] || "false"} onChange={(e) => setVals({ ...vals, [key]: e.target.value })}
            style={{ width: "100%", padding: 12, margin: "6px 0", background: "#0a0a0c", color: "#fff", border: "1px solid #333", borderRadius: 30 }}>
            <option value="false">Not fasting food</option>
            <option value="true">Fasting (tsom) food</option>
          </select>
        ) : (
          <input key={key} type={type || "text"} placeholder={label} value={vals[key] || ""}
            onChange={(e) => setVals({ ...vals, [key]: e.target.value })} />
        )
      )}
      {error && <p className="error">{error}</p>}
      {msg && <p className="success">{msg}</p>}
      <button onClick={submit}>{button}</button>
    </div>
  );
}

const rowStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  flexWrap: "wrap",
  gap: 8,
  padding: "10px 0",
  borderBottom: "1px solid #222",
};

function Manage() {
  const [types, setTypes] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    setError("");
    try {
      const [t, r, d] = await Promise.all([api("/room-types"), api("/rooms"), api("/menu/all")]);
      setTypes(t);
      setRooms(r);
      setDishes(d);
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => { load(); }, []);

  async function run(question, path, method, body) {
    if (question && !window.confirm(question)) return;
    setError("");
    setMsg("");
    try {
      await api(path, method, body);
      setMsg("Done");
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="cart" style={{ marginBottom: 24 }}>
      <h3>Manage (delete or hide)</h3>
      {error && <p className="error">{error}</p>}
      {msg && <p className="success">{msg}</p>}
      <button className="btn-outline" onClick={load}>Refresh lists</button>

      <h4 style={{ marginTop: 20 }}>Room types</h4>
      {types.map((t) => (
        <div key={t.id} style={rowStyle}>
          <span>#{t.id} {t.name} ({t.basePrice} ETB)</span>
          <button className="btn-outline"
            onClick={() => run(`Delete room type "${t.name}"?`, `/room-types/${t.id}`, "DELETE")}>
            Delete
          </button>
        </div>
      ))}

      <h4 style={{ marginTop: 20 }}>Rooms</h4>
      {rooms.map((r) => (
        <div key={r.id} style={rowStyle}>
          <span>Room {r.number} - floor {r.floor} - {r.status}</span>
          <span style={{ display: "flex", gap: 8 }}>
            <button className="btn-outline"
              onClick={() => run(null, `/rooms/${r.id}`, "PATCH",
                { status: r.status === "MAINTENANCE" ? "AVAILABLE" : "MAINTENANCE" })}>
              {r.status === "MAINTENANCE" ? "Make available" : "Maintenance"}
            </button>
            <button className="btn-outline"
              onClick={() => run(`Delete room ${r.number}?`, `/rooms/${r.id}`, "DELETE")}>
              Delete
            </button>
          </span>
        </div>
      ))}

      <h4 style={{ marginTop: 20 }}>Dishes</h4>
      {dishes.map((d) => (
        <div key={d.id} style={rowStyle}>
          <span>{d.name} - {d.price} ETB {d.available ? "" : "(hidden)"}</span>
          <span style={{ display: "flex", gap: 8 }}>
            <button className="btn-outline"
              onClick={() => run(null, `/menu/${d.id}`, "PATCH", { available: !d.available })}>
              {d.available ? "Hide" : "Show"}
            </button>
            <button className="btn-outline"
              onClick={() => run(`Delete dish "${d.name}"?`, `/menu/${d.id}`, "DELETE")}>
              Delete
            </button>
          </span>
        </div>
      ))}
    </div>
  );
}

export default function Admin() {
  const [info, setInfo] = useState("");
  const user = JSON.parse(localStorage.getItem("user") || "null");

  if (!user || user.role !== "ADMIN") {
    return <div className="form"><h2>Admin only</h2><p>Please log in with an admin account.</p></div>;
  }

  async function showAll() {
    const [types, rooms] = await Promise.all([api("/room-types"), api("/rooms")]);
    setInfo(
      "ROOM TYPES\n" + types.map((t) => `id ${t.id}: ${t.name} (${t.basePrice} ETB)`).join("\n") +
      "\n\nROOMS\n" + rooms.map((r) => `${r.number} floor ${r.floor} - type ${r.roomTypeId}`).join("\n")
    );
  }

  return (
    <div className="menu-page">
      <h2 className="section-title">Admin</h2>
      <p className="section-sub">Manage rooms and menu. Use image links (https://...), not files.</p>

      <button className="btn-outline" onClick={showAll}>Show room type IDs and rooms</button>
      {info && <pre style={{ background: "#121215", padding: 16, margin: "16px 0", whiteSpace: "pre-wrap" }}>{info}</pre>}

      <Section title="Add room type" button="Add room type"
        fields={[["name", "Name"], ["description", "Description"], ["basePrice", "Price per night", "number"],
          ["capacity", "Capacity", "number"], ["photoUrl", "Photo URL"], ["panoramaUrl", "360 panorama URL"]]}
        onSubmit={(v) => api("/room-types", "POST", v)} />

      <Section title="Add room" button="Add room"
        fields={[["number", "Room number"], ["floor", "Floor", "number"], ["roomTypeId", "Room type ID", "number"]]}
        onSubmit={(v) => api("/rooms", "POST", v)} />

      <Section title="Update room type photos" button="Update"
        fields={[["id", "Room type ID", "number"], ["photoUrl", "New photo URL"], ["panoramaUrl", "New panorama URL"]]}
        onSubmit={({ id, ...rest }) => api(`/room-types/${id}`, "PATCH", rest)} />

      <Section title="Add menu item" button="Add dish"
        fields={[["name", "Dish name"], ["nameAm", "Amharic name (optional)"], ["description", "Description"],
          ["price", "Price (ETB)", "number"], ["category", "Category (Main, Drinks...)"], ["isFasting", "", "fasting"],
          ["image", "Image URL (optional)"]]}
        onSubmit={(v) => api("/menu", "POST", v)} />

      <Manage />
    </div>
  );
}