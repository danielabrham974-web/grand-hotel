const prisma = require("./prisma");

// Holidays as MM-DD (Genna, Timkat, Enkutatash, Meskel). Edit as you like.
const HOLIDAYS = ["01-07", "01-19", "09-11", "09-27"];

async function quote(roomType, checkIn, checkOut) {
  const totalRooms = await prisma.room.count({
    where: { roomTypeId: roomType.id, status: { not: "MAINTENANCE" } },
  });

  const breakdown = [];
  let total = 0;

  for (let d = new Date(checkIn); d < checkOut; d = new Date(d.getTime() + 86400000)) {
    let extra = 0;
    const reasons = [];

    const day = d.getUTCDay(); // 5 = Friday, 6 = Saturday
    if (day === 5 || day === 6) {
      extra += 0.15;
      reasons.push("Weekend +15%");
    }

    const key =
      String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
    if (HOLIDAYS.includes(key)) {
      extra += 0.25;
      reasons.push("Holiday +25%");
    }

    const booked = await prisma.booking.count({
      where: {
        status: { not: "CANCELLED" },
        room: { roomTypeId: roomType.id },
        checkIn: { lte: d },
        checkOut: { gt: d },
      },
    });
    const occupancy = totalRooms ? booked / totalRooms : 0;
    if (occupancy >= 0.8) {
      extra += 0.2;
      reasons.push("High demand +20%");
    } else if (occupancy <= 0.3) {
      extra -= 0.1;
      reasons.push("Low demand -10%");
    }

    const price = Math.round(roomType.basePrice * (1 + extra));
    total += price;
    breakdown.push({ date: d.toISOString().slice(0, 10), price, reasons });
  }

  return { total, breakdown };
}

module.exports = { quote };