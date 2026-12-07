import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api";
import { BASE } from "../config";

export default function PaymentResult() {
  const { txRef } = useParams();
  const [r, setR] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/payments/verify/${txRef}`).then(setR).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="form">
      {error && <p className="error">{error}</p>}
      {r && r.status === "CONFIRMED" && (
        <>
          <h2>Payment received</h2>
          <p className="success">Room {r.room} is confirmed. Total {r.total} ETB.</p>
          <Link to="/my-bookings">See my booking and QR code</Link>
        </>
      )}
      {r && r.status === "PENDING" && <p className="error">Payment not confirmed yet. Try again in a moment.</p>}
      {r && r.status === "CANCELLED" && <p className="error">This booking expired. Please book again.</p>}
    </div>
  );
}