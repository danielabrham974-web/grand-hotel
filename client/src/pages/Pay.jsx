import { useParams, useNavigate } from "react-router-dom";
import { api } from "../api";
import { BASE } from "../config";

export default function Pay() {
  const { txRef } = useParams();
  const navigate = useNavigate();

  async function pay() {
    await api("/payments/mock-confirm", "POST", { txRef });
    navigate(`/payment-result/${txRef}`);
  }

  return (
    <div className="form">
      <h2>Demo payment</h2>
      <p style={{ marginBottom: 16 }}>Reference: {txRef}</p>
      <button onClick={pay}>Pay with Telebirr (demo)</button>
    </div>
  );
}