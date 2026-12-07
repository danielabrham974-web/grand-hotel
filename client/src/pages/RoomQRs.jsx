import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { api } from "../api";
import { BASE } from "../config";

export default function RoomQRs() {
  const [rooms, setRooms] = useState([]);
  const [host, setHost] = useState(window.location.origin);

  useEffect(() => {
    api("/rooms").then(setRooms).catch(() => {});
  }, []);

  return (
    <div className="menu-page">
      <h2 className="section-title">Room QR codes</h2>
      <p className="section-sub">Print these and place one in each room</p>
      <div className="cart">
        <p>Website address (use your laptop IP for phones):</p>
        <input value={host} onChange={(e) => setHost(e.target.value)} />
      </div>
      <div className="grid" style={{ padding: "30px 0" }}>
        {rooms.map((r) => (
          <div className="card" key={r.id} style={{ textAlign: "center", padding: 20 }}>
            <div style={{ background: "#fff", padding: 12, display: "inline-block", borderRadius: 8 }}>
              <QRCodeSVG value={`${host}/room/${r.number}`} size={150} />
            </div>
            <h3 style={{ marginTop: 12 }}>Room {r.number}</h3>
          </div>
        ))}
      </div>
    </div>
  );
}