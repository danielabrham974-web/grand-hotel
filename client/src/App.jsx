import { useState } from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import Rooms from "./pages/Rooms";
import Menu from "./pages/Menu";
import Auth from "./pages/Auth";
import Kitchen from "./pages/Kitchen";

export default function App() {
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
          <Link to="/">Rooms</Link>{" "}
          <Link to="/menu">Menu</Link>{" "}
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
      </Routes>
    </BrowserRouter>
  );
}