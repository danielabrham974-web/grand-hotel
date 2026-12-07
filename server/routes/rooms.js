const express = require("express");
const prisma = require("../prisma");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();
const adminOnly = [requireAuth, requireRole("ADMIN")];

// ---------- ROOM TYPES ----------

// Anyone can see room types
router.get("/room-types", async (req, res) => {
  const types = await prisma.roomType.findMany({
    include: { _count: { select: { rooms: true } } },
  });
  res.json(types);
});

// Admin adds a room type
router.post("/room-types", adminOnly, async (req, res) => {
  try {
    const { name, description, basePrice, capacity, photoUrl, panoramaUrl } = req.body;
    if (!name || !description || !basePrice || !capacity) {
      return res.status(400).json({ message: "name, description, basePrice and capacity are required" });
    }
    const type = await prisma.roomType.create({
      data: {
        name,
        description,
        basePrice: Number(basePrice),
        capacity: Number(capacity),
        photoUrl: photoUrl || null,
        panoramaUrl: panoramaUrl || null,
      },
    });
    res.status(201).json(type);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Admin deletes a room type
router.delete("/room-types/:id", adminOnly, async (req, res) => {
  try {
    await prisma.roomType.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(400).json({ message: "Cannot delete (rooms may still use this type)" });
  }
});

// ---------- ROOMS ----------

// Anyone can see rooms
router.get("/rooms", async (req, res) => {
  const rooms = await prisma.room.findMany({
    include: { roomType: true },
    orderBy: { number: "asc" },
  });
  res.json(rooms);
});

// Admin adds a room
router.post("/rooms", adminOnly, async (req, res) => {
  try {
    const { number, floor, roomTypeId } = req.body;
    if (!number || floor === undefined || !roomTypeId) {
      return res.status(400).json({ message: "number, floor and roomTypeId are required" });
    }
    const room = await prisma.room.create({
      data: { number: String(number), floor: Number(floor), roomTypeId: Number(roomTypeId) },
    });
    res.status(201).json(room);
  } catch (err) {
    console.error(err);
    res.status(400).json({ message: "Could not create room (room number may already exist)" });
  }
});

// Admin changes a room's status (AVAILABLE, MAINTENANCE, OCCUPIED)
router.patch("/rooms/:id", adminOnly, async (req, res) => {
  try {
    const { status } = req.body;
    if (!["AVAILABLE", "MAINTENANCE", "OCCUPIED"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    const room = await prisma.room.update({
      where: { id: Number(req.params.id) },
      data: { status },
    });
    res.json(room);
  } catch (err) {
    res.status(400).json({ message: "Could not update room" });
  }
});

// Admin deletes a room
router.delete("/rooms/:id", adminOnly, async (req, res) => {
  try {
    await prisma.room.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(400).json({ message: "Cannot delete: this room has bookings. Set it to Maintenance instead." });
  }
});

// Admin updates a room type (for example, to add the panorama)
router.patch("/room-types/:id", adminOnly, async (req, res) => {
  try {
    const { name, description, basePrice, capacity, photoUrl, panoramaUrl } = req.body;
    const data = {};
    if (name) data.name = name;
    if (description) data.description = description;
    if (basePrice) data.basePrice = Number(basePrice);
    if (capacity) data.capacity = Number(capacity);
    if (photoUrl !== undefined) data.photoUrl = photoUrl || null;
    if (panoramaUrl !== undefined) data.panoramaUrl = panoramaUrl || null;

    const updated = await prisma.roomType.update({
      where: { id: Number(req.params.id) },
      data,
    });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: "Could not update room type" });
  }
});

module.exports = router;