import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { api } from "../api";
import { BASE } from "../config";

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/bookings/mine").then(setBookings).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="menu-page">
      <h2 className="section-title">My Bookings</h2>
      <p className="section-sub">Show your QR code at reception to check in</p>
      {error && <p className="error">{error}</p>}
      {bookings.map((b) => (
        <div className="menu-item" key={b.id}>
          <div>
            <h4>{b.room.roomType.name} - Room {b.room.number}</h4>
            <p>{b.checkIn.slice(0, 10)} to {b.checkOut.slice(0, 10)} · {b.totalPrice} ETB</p>
            <span className="badge">{b.status.replace("_", " ")}</span>
            {b.code && <p>Code: <b>{b.code}</b></p>}
          </div>
          {b.code && b.status !== "CANCELLED" && (
            <div style={{ background: "#fff", padding: 8, borderRadius: 8 }}>
              <QRCodeSVG value={b.code} size={110} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}