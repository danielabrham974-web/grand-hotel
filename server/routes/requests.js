const express = require("express");
const prisma = require("../prisma");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();
const staff = [requireAuth, requireRole("ADMIN", "RECEPTION", "HOUSEKEEPING")];
const TYPES = ["TOWELS", "CLEANING", "LATE_CHECKOUT", "MAINTENANCE", "DO_NOT_DISTURB"];
const STATUSES = ["OPEN", "IN_PROGRESS", "DONE"];

// Guest: send a request (goes to the room of their latest booking)
router.post("/requests", requireAuth, async (req, res) => {
  try {
    const { type, details } = req.body;
    if (!TYPES.includes(type)) return res.status(400).json({ message: "Invalid request type" });

    const booking = await prisma.booking.findFirst({
      where: { userId: req.user.id, status: { not: "CANCELLED" } },
      orderBy: { createdAt: "desc" },
    });
    if (!booking) return res.status(400).json({ message: "Please book a room first" });

    const request = await prisma.request.create({
      data: { userId: req.user.id, roomId: booking.roomId, type, details: details || null },
      include: { room: true, user: { select: { name: true } } },
    });
    req.app.get("io").emit("request:new", request);
    res.status(201).json(request);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// Guest: my requests
router.get("/requests/mine", requireAuth, async (req, res) => {
  const list = await prisma.request.findMany({
    where: { userId: req.user.id },
    include: { room: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(list);
});

// Staff: all requests
router.get("/requests", staff, async (req, res) => {
  const list = await prisma.request.findMany({
    include: { room: true, user: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(list);
});

// Staff: change status
router.patch("/requests/:id/status", staff, async (req, res) => {
  const { status } = req.body;
  if (!STATUSES.includes(status)) return res.status(400).json({ message: "Invalid status" });
  try {
    const r = await prisma.request.update({ where: { id: Number(req.params.id) }, data: { status } });
    req.app.get("io").emit("request:updated", { id: r.id, status: r.status });
    res.json(r);
  } catch {
    res.status(404).json({ message: "Request not found" });
  }
});

module.exports = router;