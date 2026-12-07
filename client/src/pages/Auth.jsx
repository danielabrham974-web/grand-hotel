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

  async function submit(e) {
    e.preventDefault(); // stop the page from reloading when the form is sent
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
    <form className="form" onSubmit={submit}>
      <h2>{isSignup ? t("create") : t("welcome")}</h2>
      {error && <p className="error">{error}</p>}
      {isSignup && (
        <input
          name="name"
          placeholder={t("fullName")}
          autoComplete="name"
          onChange={change}
        />
      )}
      <input
        name="email"
        type="email"
        placeholder={t("email")}
        autoComplete="email"
        autoCapitalize="none"
        onChange={change}
      />
      <input
        name="password"
        type="password"
        placeholder={t("password")}
        autoComplete={isSignup ? "new-password" : "current-password"}
        onChange={change}
      />
      <button type="submit">{isSignup ? t("signup") : t("loginBtn")}</button>
      <br />
      <button type="button" className="link" onClick={() => setIsSignup(!isSignup)}>
        {isSignup ? t("haveAccount") : t("newAccount")}
      </button>
    </form>
  );
}