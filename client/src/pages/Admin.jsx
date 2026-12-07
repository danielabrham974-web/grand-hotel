import { useState } from "react";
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
    </div>
  );
}