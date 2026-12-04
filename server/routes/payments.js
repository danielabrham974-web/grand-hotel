require("dotenv").config();
const express = require("express");
const prisma = require("../prisma");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
const CHAPA = process.env.CHAPA_SECRET_KEY;
const CLIENT = process.env.CLIENT_URL || "http://localhost:5173";

async function confirm(booking) {
  if (booking.status === "PENDING") {
    return prisma.booking.update({
      where: { id: booking.id },
      data: { status: "CONFIRMED", paidAt: new Date() },
    });
  }
  return booking;
}

// Start payment for my pending booking (amount comes from the database)
router.post("/payments/start", requireAuth, async (req, res) => {
  const booking = await prisma.booking.findUnique({
    where: { id: Number(req.body.bookingId) },
    include: { user: true },
  });
  if (!booking || booking.userId !== req.user.id) return res.status(404).json({ message: "Booking not found" });
  if (booking.status !== "PENDING") return res.status(400).json({ message: "Booking is not waiting for payment" });

  // Demo mode: no gateway key
  if (!CHAPA) return res.json({ checkoutUrl: `${CLIENT}/pay/${booking.txRef}` });

  // Chapa test/live mode
  try {
    const r = await fetch("https://api.chapa.co/v1/transaction/initialize", {
      method: "POST",
      headers: { Authorization: `Bearer ${CHAPA}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: String(booking.totalPrice),
        currency: "ETB",
        email: booking.user.email,
        first_name: booking.user.name,
        tx_ref: booking.txRef,
        return_url: `${CLIENT}/payment-result/${booking.txRef}`,
      }),
    });
    const data = await r.json();
    if (!data.data?.checkout_url) return res.status(502).json({ message: "Payment provider error" });
    res.json({ checkoutUrl: data.data.checkout_url });
  } catch (e) {
    res.status(502).json({ message: "Could not reach payment provider" });
  }
});

// Demo only: pretend the payment succeeded
router.post("/payments/mock-confirm", requireAuth, async (req, res) => {
  if (CHAPA) return res.status(403).json({ message: "Not available in live mode" });
  const booking = await prisma.booking.findUnique({ where: { txRef: String(req.body.txRef) } });
  if (!booking || booking.userId !== req.user.id) return res.status(404).json({ message: "Not found" });
  res.json(await confirm(booking));
});

// The server checks the payment itself, then confirms
router.get("/payments/verify/:txRef", requireAuth, async (req, res) => {
  const booking = await prisma.booking.findUnique({ where: { txRef: req.params.txRef } });
  if (!booking || booking.userId !== req.user.id) return res.status(404).json({ message: "Not found" });

  if (CHAPA && booking.status === "PENDING") {
    try {
      const r = await fetch(`https://api.chapa.co/v1/transaction/verify/${booking.txRef}`, {
        headers: { Authorization: `Bearer ${CHAPA}` },
      });
      const data = await r.json();
      if (data.status === "success" && data.data?.status === "success") await confirm(booking);
    } catch (e) {
      return res.status(502).json({ message: "Could not verify payment" });
    }
  }
  const fresh = await prisma.booking.findUnique({ where: { id: booking.id }, include: { room: true } });
  res.json({ status: fresh.status, room: fresh.room.number, total: fresh.totalPrice });
});

module.exports = router;