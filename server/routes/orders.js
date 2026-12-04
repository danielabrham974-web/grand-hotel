const express = require("express");
const prisma = require("../prisma");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();
const staff = [requireAuth, requireRole("ADMIN", "CHEF", "RECEPTION")];
const STATUSES = ["RECEIVED", "PREPARING", "ON_THE_WAY", "DELIVERED"];

// Guest: place an order (prices are taken from the database, not from the browser)
router.post("/orders", requireAuth, async (req, res) => {
  try {
    const { items, notes } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Your cart is empty" });
    }

    const ids = items.map((i) => Number(i.menuItemId));
    const dishes = await prisma.menuItem.findMany({ where: { id: { in: ids }, available: true } });

    let total = 0;
    const lines = [];
    for (const i of items) {
      const dish = dishes.find((d) => d.id === Number(i.menuItemId));
      const qty = Math.floor(Number(i.quantity));
      if (!dish || !(qty > 0) || qty > 20) {
        return res.status(400).json({ message: "Invalid item in cart" });
      }
      total += dish.price * qty;
      lines.push({ menuItemId: dish.id, quantity: qty, price: dish.price });
    }

    // The order goes to the room of the guest's latest booking
    const booking = await prisma.booking.findFirst({
      where: { userId: req.user.id, status: { not: "CANCELLED" } },
      orderBy: { createdAt: "desc" },
    });
    if (!booking) {
      return res.status(400).json({ message: "Please book a room first, so we know where to deliver" });
    }

    const order = await prisma.order.create({
      data: { userId: req.user.id, roomId: booking.roomId, total, notes: notes || null, items: { create: lines } },
      include: { items: { include: { menuItem: true } }, room: true },
    });
        req.app.get("io").emit("order:new", order);
    res.status(201).json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// Guest: my orders
router.get("/orders/mine", requireAuth, async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: req.user.id },
    include: { items: { include: { menuItem: true } }, room: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(orders);
});

// Staff: all orders
router.get("/orders", staff, async (req, res) => {
  const orders = await prisma.order.findMany({
    include: { items: { include: { menuItem: true } }, room: true, user: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(orders);
});

// Staff: change status
router.patch("/orders/:id/status", staff, async (req, res) => {
  const { status } = req.body;
  if (!STATUSES.includes(status)) return res.status(400).json({ message: "Invalid status" });
  try {
    const order = await prisma.order.update({
      where: { id: Number(req.params.id) },
      data: { status },
    });
    req.app.get("io").emit("order:updated", { id: order.id, status: order.status });
    res.json(order);
  } catch {
    res.status(404).json({ message: "Order not found" });
  }
});
// Guest scans the room QR: order to that room, no booking needed
router.post("/orders/room/:number", requireAuth, async (req, res) => {
  try {
    const room = await prisma.room.findUnique({ where: { number: String(req.params.number) } });
    if (!room) return res.status(404).json({ message: "Room not found" });

    // Only allow if a guest is checked in or has a booking for this room
    const now = new Date();
    const booking = await prisma.booking.findFirst({
      where: {
        roomId: room.id,
        userId: req.user.id,
        status: { in: ["CONFIRMED", "CHECKED_IN"] },
        checkOut: { gt: now },
      },
    });
    if (!booking) return res.status(403).json({ message: "You have no active booking for this room" });

    const { items, notes } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Your cart is empty" });
    }

    const dishes = await prisma.menuItem.findMany({
      where: { id: { in: items.map((i) => Number(i.menuItemId)) }, available: true },
    });

    let total = 0;
    const lines = [];
    for (const i of items) {
      const dish = dishes.find((d) => d.id === Number(i.menuItemId));
      const qty = Math.floor(Number(i.quantity));
      if (!dish || !(qty > 0) || qty > 20) return res.status(400).json({ message: "Invalid item in cart" });
      total += dish.price * qty;
      lines.push({ menuItemId: dish.id, quantity: qty, price: dish.price });
    }

    const order = await prisma.order.create({
      data: { userId: req.user.id, roomId: room.id, total, notes: notes || null, items: { create: lines } },
      include: { items: { include: { menuItem: true } }, room: true },
    });
    req.app.get("io").emit("order:new", order);
    res.status(201).json(order);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});
module.exports = router;