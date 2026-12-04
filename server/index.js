require("dotenv").config();
const http = require("http");
const express = require("express");
const cors = require("cors");
const path = require("path");
const { Server } = require("socket.io");
const { requireAuth } = require("./middleware/auth");

const app = express();
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
app.set("io", io);

io.on("connection", (socket) => {
  console.log("Client connected");
});

app.get("/", (req, res) => {
  res.send("Grand Hotel API is running");
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api", require("./routes/rooms"));
app.use("/api", require("./routes/bookings"));
app.use("/api", require("./routes/menu"));
app.use("/api", require("./routes/orders"));
app.use("/api", require("./routes/requests"));
app.use("/api", require("./routes/payments"));

app.get("/api/me", requireAuth, (req, res) => {
  res.json({ message: "You are logged in", user: req.user });
});

server.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});