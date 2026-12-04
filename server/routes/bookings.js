const express = require("express");
const prisma = require("../prisma");
const { requireAuth } = require("../middleware/auth");
const { quote } = require("../pricing");
const crypto = require("crypto");

const router = express.Router();

function parseDates(checkInStr, checkOutStr) {
  const checkIn = new Date(checkInStr);
  const checkOut = new Date(checkOutStr);
  if (isNaN(checkIn) || isNaN(checkOut)) return { error: "Invalid dates" };
  if (checkOut <= checkIn) return { error: "Check-out must be after check-in" };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (checkIn < today) return { error: "Check-in cannot be in the past" };
  const nights = Math.round((checkOut - checkIn) / 86400000);
  return { checkIn, checkOut, nights };
}

// A room is free if NO active booking overlaps the dates
function findFreeRoom(roomTypeId, checkIn, checkOut) {
  return prisma.room.findFirst({
    where: {
      roomTypeId,
      status: { not: "MAINTENANCE" },
      bookings: {
        none: {
          status: { not: "CANCELLED" },
          checkIn: { lt: checkOut },
          checkOut: { gt: checkIn },
        },
      },
    },
  });
}

// Which room types are available for these dates? (public)
// Example: /api/availability?checkIn=2026-12-05&checkOut=2026-12-08
router.get("/availability", async (req, res) => {
    await prisma.booking.updateMany({
    where: { status: "PENDING", createdAt: { lt: new Date(Date.now() - 15 * 60000) } },
    data: { status: "CANCELLED" },
  });
  const d = parseDates(req.query.checkIn, req.query.checkOut);
  if (d.error) return res.status(400).json({ message: d.error });

  const types = await prisma.roomType.findMany();
  const result = [];
  for (const t of types) {
    const free = await prisma.room.count({
      where: {
        roomTypeId: t.id,
        status: { not: "MAINTENANCE" },
        bookings: {
          none: {
            status: { not: "CANCELLED" },
            checkIn: { lt: d.checkOut },
            checkOut: { gt: d.checkIn },
          },
        },
      },
    });
    const q = await quote(t, d.checkIn, d.checkOut);
    result.push({
      ...t,
      freeRooms: free,
      nights: d.nights,
      totalPrice: q.total,
      breakdown: q.breakdown,
    });
  }
  res.json(result);
});
  if (booking.status === "PENDING") return res.status(400).json({ message: "Booking is not paid yet" });

// Create a booking (logged-in guest)
router.post("/bookings", requireAuth, async (req, res) => {
  try {
    const { roomTypeId, checkIn, checkOut } = req.body;
    if (!roomTypeId) return res.status(400).json({ message: "roomTypeId is required" });
        

    const d = parseDates(checkIn, checkOut);
    if (d.error) return res.status(400).json({ message: d.error });

    const type = await prisma.roomType.findUnique({ where: { id: Number(roomTypeId) } });
    if (!type) return res.status(404).json({ message: "Room type not found" });

    const room = await findFreeRoom(type.id, d.checkIn, d.checkOut);
    if (!room) return res.status(400).json({ message: "No room of this type is free on those dates" });
    const q = await quote(type, d.checkIn, d.checkOut);
    const booking = await prisma.booking.create({
      data: {
        userId: req.user.id,
        roomId: room.id,
        checkIn: d.checkIn,
        checkOut: d.checkOut,
               totalPrice: q.total, 
                       code: "GH-" + crypto.randomBytes(4).toString("hex").toUpperCase(),// dynamic pricing comes later
                               status: "PENDING",
        txRef: "GH-TX-" + crypto.randomBytes(6).toString("hex"),
      },
      include: { room: { include: { roomType: true } } },
    });

    res.status(201).json(booking);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
  
});


// My bookings
router.get("/bookings/mine", requireAuth, async (req, res) => {
  const bookings = await prisma.booking.findMany({
    where: { userId: req.user.id },
    include: { room: { include: { roomType: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(bookings);
});

// Cancel my booking
router.patch("/bookings/:id/cancel", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking || booking.userId !== req.user.id) {
    return res.status(404).json({ message: "Booking not found" });
  }
  const updated = await prisma.booking.update({
    where: { id },
    data: { status: "CANCELLED" },
  });
  res.json(updated);
});
const { requireRole } = require("../middleware/auth");

// Reception: check a guest in using the code from the QR
router.post("/bookings/checkin", requireAuth, requireRole("ADMIN", "RECEPTION"), async (req, res) => {
  const code = String(req.body.code || "").trim().toUpperCase();
  const booking = await prisma.booking.findUnique({
    where: { code },
    include: { user: { select: { name: true } }, room: true },
  });
  if (!booking) return res.status(404).json({ message: "Code not found" });
  if (booking.status === "CANCELLED") return res.status(400).json({ message: "This booking is cancelled" });
  if (booking.status === "CHECKED_IN") return res.status(400).json({ message: "Already checked in" });

  await prisma.booking.update({ where: { id: booking.id }, data: { status: "CHECKED_IN" } });
  await prisma.room.update({ where: { id: booking.roomId }, data: { status: "OCCUPIED" } });
  res.json({ message: `Checked in ${booking.user.name} to room ${booking.room.number}` });
});
module.exports = router;