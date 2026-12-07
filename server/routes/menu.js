const express = require("express");
const prisma = require("../prisma");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();
const adminOnly = [requireAuth, requireRole("ADMIN")];

// Anyone: see the menu
router.get("/menu", async (req, res) => {
  const items = await prisma.menuItem.findMany({
    where: { available: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
  res.json(items);
});

// Admin: see ALL dishes, including hidden ones
router.get("/menu/all", adminOnly, async (req, res) => {
  const items = await prisma.menuItem.findMany({
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
  res.json(items);
});

// Admin: add a dish
router.post("/menu", adminOnly, async (req, res) => {
  try {
    const { name, nameAm, description, price, category, isFasting, image } = req.body;
    if (!name || !price || !category) {
      return res.status(400).json({ message: "name, price and category are required" });
    }
    const item = await prisma.menuItem.create({
      data: {
        name,
        nameAm: nameAm || null,
        description: description || "",
        price: Number(price),
        category,
        isFasting: isFasting === true || isFasting === "true",
        image: image || null,
      },
    });
    res.status(201).json(item);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// Admin: edit a dish
router.patch("/menu/:id", adminOnly, async (req, res) => {
  try {
    const { name, nameAm, description, price, category, isFasting, image, available } = req.body;
    const data = {};
    if (name) data.name = name;
    if (nameAm !== undefined) data.nameAm = nameAm || null;
    if (description !== undefined) data.description = description;
    if (price) data.price = Number(price);
    if (category) data.category = category;
    if (isFasting !== undefined) data.isFasting = isFasting === true || isFasting === "true";
    if (image !== undefined) data.image = image || null;
    if (available !== undefined) data.available = available === true || available === "true";

    const item = await prisma.menuItem.update({ where: { id: Number(req.params.id) }, data });
    res.json(item);
  } catch (err) {
    res.status(400).json({ message: "Could not update dish" });
  }
});

// Admin: delete a dish
router.delete("/menu/:id", adminOnly, async (req, res) => {
  try {
    await prisma.menuItem.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(400).json({ message: "Cannot delete: this dish is in past orders. Hide it instead." });
  }
});

module.exports = router;