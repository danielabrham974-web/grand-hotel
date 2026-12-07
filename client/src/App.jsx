import { useState } from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import Rooms from "./pages/Rooms";
import Menu from "./pages/Menu";
import Auth from "./pages/Auth";
import Kitchen from "./pages/Kitchen";
import { useTranslation } from "react-i18next";
import MyBookings from "./pages/MyBookings";
import Reception from "./pages/Reception";
import Requests from "./pages/Requests";
import Housekeeping from "./pages/Housekeeping";
import RoomOrder from "./pages/RoomOrder";
import RoomQRs from "./pages/RoomQRs";
import Pay from "./pages/Pay";
import PaymentResult from "./pages/PaymentResult";
import Admin from "./pages/Admin";
export default function App() {
    const { t, i18n } = useTranslation();
  function switchLang() {
    const next = i18n.language === "en" ? "am" : "en";
    i18n.changeLanguage(next);
    localStorage.setItem("lang", next);
  }
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
  });

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  }

  return (
    <BrowserRouter>
      <nav className="nav">
        <Link to="/" className="logo">GRAND HOTEL</Link>
        <div>
          <Link to="/">{t("rooms")}</Link>{" "}
<Link to="/menu">{t("menu")}</Link>{" "}
{user && <Link to="/my-bookings">My bookings</Link>}{" "}
{user && ["ADMIN", "RECEPTION"].includes(user.role) && <Link to="/reception">Reception</Link>}{" "}
{user && ["ADMIN", "CHEF", "RECEPTION"].includes(user.role) && <Link to="/kitchen">Kitchen</Link>}{" "}
{user && <Link to="/services">Services</Link>}{" "}
{user && ["ADMIN", "RECEPTION", "HOUSEKEEPING"].includes(user.role) && <Link to="/housekeeping">Housekeeping</Link>}{" "}
{user && user.role === "ADMIN" && <Link to="/admin">Admin</Link>}{" "}
<button className="btn-outline" onClick={switchLang}>{i18n.language === "en" ? "አማርኛ" : "English"}</button>{" "}
          {user && ["ADMIN", "CHEF", "RECEPTION"].includes(user.role) && <Link to="/kitchen">Kitchen</Link>}{" "}
          {user ? (
            <>
              <span>Hello, {user.name}</span>
              <button onClick={logout}>Log out</button>
            </>
          ) : (
            <Link to="/login">Login</Link>
          )}
        </div>
      </nav>
      <Routes>
        <Route path="/" element={<Rooms />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/login" element={<Auth setUser={setUser} />} />
        <Route path="/kitchen" element={<Kitchen />} />
        <Route path="/my-bookings" element={<MyBookings />} />
<Route path="/reception" element={<Reception />} />
<Route path="/services" element={<Requests />} />
<Route path="/housekeeping" element={<Housekeeping />} />
<Route path="/room/:number" element={<RoomOrder />} />
<Route path="/admin/qr" element={<RoomQRs />} />
<Route path="/pay/:txRef" element={<Pay />} />
<Route path="/payment-result/:txRef" element={<PaymentResult />} />
<Route path="/admin" element={<Admin />} />
      </Routes>
    </BrowserRouter>
  );
}