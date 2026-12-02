import { useEffect, useState } from "react";
import { api } from "../api";

export default function Rooms() {
  const [types, setTypes] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [dates, setDates] = useState({ checkIn: "", checkOut: "" });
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

  // start the 360 viewer when a tour is opened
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

  async function book(typeId) {
    setMessage("");
    setError("");
    if (!dates.checkIn || !dates.checkOut) {
      setError("Choose check-in and check-out dates first");
      return;
    }
    try {
      const b = await api("/bookings", "POST", { roomTypeId: typeId, ...dates });
      setMessage(`Booked! Room ${b.room.number}, total ${b.totalPrice} ETB`);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

    return (
    <>
      <div className="hero">
        <p className="eyebrow">ADDIS ABABA · ETHIOPIA</p>
        <h1>Grand Hotel</h1>
        <p className="sub">Luxury rooms, fine dining and unforgettable experiences in the heart of the city.</p>
        <div className="search">
          <input type="date" value={dates.checkIn} onChange={(e) => setDates({ ...dates, checkIn: e.target.value })} />
          <input type="date" value={dates.checkOut} onChange={(e) => setDates({ ...dates, checkOut: e.target.value })} />
          <button onClick={load}>Check availability</button>
        </div>
        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}
      </div>

      <h2 className="section-title">Rooms & Suites</h2>
      <p className="section-sub">Explore every room in 360° before you book</p>

      <div className="grid">
        {types.map((t) => (
          <div className="card" key={t.id}>
            <div className="imgwrap">
              {t.photoUrl ? <img src={t.photoUrl} alt={t.name} /> : <div className="noimg" />}
            </div>
            <div className="body">
              <h3>{t.name}</h3>
              <p>{t.description}</p>
              <span className="badge">Up to {t.capacity} guests</span>
              {t.freeRooms !== undefined && <span className="badge">{t.freeRooms} available</span>}
              <p className="price">
                {t.totalPrice ? `${t.totalPrice} ETB · ${t.nights} night(s)` : `${t.basePrice} ETB / night`}
              </p>
              <div className="actions">
                {t.panoramaUrl && <button className="btn-outline" onClick={() => setTour(t)}>360° Tour</button>}
                {(t.freeRooms === undefined || t.freeRooms > 0) && (
                  <button onClick={() => book(t.id)}>Book now</button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {tour && (
        <div className="modal" onClick={() => setTour(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>{tour.name} - Virtual tour</h3>
            <div id="pano" style={{ width: "100%", height: "70vh" }}></div>
            <button onClick={() => setTour(null)}>Close</button>
          </div>
        </div>
      )}
    </>
  );
}