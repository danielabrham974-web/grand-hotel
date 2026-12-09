import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../api";
import { BASE } from "../config";

// Date helpers: "YYYY-MM-DD" in the phone's local time
const fmt = (d) => d.toLocaleDateString("en-CA");
const addDays = (str, n) => {
  const d = new Date(str + "T00:00:00");
  d.setDate(d.getDate() + n);
  return fmt(d);
};

export default function Rooms() {
  const { t } = useTranslation();
  const today = fmt(new Date());
  const [types, setTypes] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [dates, setDates] = useState({
    checkIn: today,
    checkOut: addDays(today, 1),
  });
  const [tour, setTour] = useState(null);

  async function load() {
    setError("");
    try {
      if (dates.checkIn && dates.checkOut) {
        setTypes(await api(`/availability?checkIn=${dates.checkIn}&checkOut=${dates.checkOut}`));
      } else {
        setTypes(await api("/room-types"));
      }
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!tour) return;
    const viewer = window.pannellum.viewer("pano", {
      type: "equirectangular",
      panorama: tour.panoramaUrl,
      autoLoad: true,
      autoRotate: -2,
      showFullscreenCtrl: true,
    });
    return () => viewer.destroy();
  }, [tour]);

  function changeCheckIn(value) {
    if (!value) return;
    // if check-out is not after the new check-in, move it to the next day
    const checkOut = dates.checkOut > value ? dates.checkOut : addDays(value, 1);
    setDates({ checkIn: value, checkOut });
  }

  function changeCheckOut(value) {
    if (!value) return;
    setDates({ ...dates, checkOut: value });
  }

  async function book(typeId) {
    setMessage("");
    setError("");
    if (!dates.checkIn || !dates.checkOut) {
      setError("Choose check-in and check-out dates first");
      return;
    }
    try {
      const b = await api("/bookings", "POST", { roomTypeId: typeId, ...dates });
      const p = await api("/payments/start", "POST", { bookingId: b.id });
      window.location.href = p.checkoutUrl;
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <div className="hero">
        <p className="eyebrow">{t("eyebrow")}</p>
        <h1>Grand Hotel</h1>
        <p className="sub">{t("sub")}</p>
        <div className="search">
          <input
            type="date"
            value={dates.checkIn}
            min={today}
            onChange={(e) => changeCheckIn(e.target.value)}
          />
          <input
            type="date"
            value={dates.checkOut}
            min={addDays(dates.checkIn, 1)}
            onChange={(e) => changeCheckOut(e.target.value)}
          />
          <button onClick={load}>{t("check")}</button>
        </div>
        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}
      </div>

      <h2 className="section-title">{t("roomsTitle")}</h2>
      <p className="section-sub">{t("roomsSub")}</p>

      <div className="grid">
        {types.map((r) => (
          <div className="card" key={r.id}>
            <div className="imgwrap">
             {(r.photoUrl || r.panoramaUrl)
  ? <img src={r.photoUrl || r.panoramaUrl} alt={r.name} />
  : <div className="noimg" />}
            </div>
            <div className="body">
              <h3>{r.name}</h3>
              <p>{r.description}</p>
              <span className="badge">{t("guests", { count: r.capacity })}</span>
              {r.freeRooms !== undefined && <span className="badge">{t("available", { count: r.freeRooms })}</span>}
              <p className="price">
                {r.totalPrice ? `${r.totalPrice} ETB · ${r.nights}` : `${r.basePrice} ${t("perNight")}`}
              </p>
              {r.breakdown &&
                [...new Set(r.breakdown.flatMap((b) => b.reasons))].map((x) => (
                  <span className="badge" key={x}>{x}</span>
                ))}
              <div className="actions">
                {r.panoramaUrl && <button className="btn-outline" onClick={() => setTour(r)}>{t("tour")}</button>}
                {(r.freeRooms === undefined || r.freeRooms > 0) && (
                  <button onClick={() => book(r.id)}>{t("book")}</button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {tour && (
        <div className="modal" onClick={() => setTour(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>{tour.name}</h3>
            <div id="pano" style={{ width: "100%", height: "70vh" }}></div>
            <button onClick={() => setTour(null)}>X</button>
          </div>
        </div>
      )}
    </>
  );
}