require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const { requireAuth } = require("./middleware/auth");

const app = express();
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/", (req, res) => {
  res.send("Grand Hotel API is running");
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api", require("./routes/rooms"));
app.use("/api", require("./routes/bookings"));
app.use("/api", require("./routes/menu"));

app.get("/api/me", requireAuth, (req, res) => {
  res.json({ message: "You are logged in", user: req.user });
});

app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});