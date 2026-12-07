import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { api } from "../api";
import { BASE } from "../config";

export default function Auth({ setUser }) {
  const { t } = useTranslation();
  const [isSignup, setIsSignup] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit() {
    setError("");
    try {
      if (isSignup) {
        await api("/auth/signup", "POST", form);
      }
      const data = await api("/auth/login", "POST", {
        email: form.email,
        password: form.password,
      });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setUser(data.user);
      navigate("/");
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="form">
      <h2>{isSignup ? t("create") : t("welcome")}</h2>
      {error && <p className="error">{error}</p>}
      {isSignup && <input name="name" placeholder={t("fullName")} onChange={change} />}
      <input name="email" placeholder={t("email")} onChange={change} />
      <input name="password" type="password" placeholder={t("password")} onChange={change} />
      <button onClick={submit}>{isSignup ? t("signup") : t("loginBtn")}</button>
      <br />
      <button className="link" onClick={() => setIsSignup(!isSignup)}>
        {isSignup ? t("haveAccount") : t("newAccount")}
      </button>
    </div>
  );
}