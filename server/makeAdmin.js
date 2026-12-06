require("dotenv").config();
const prisma = require("./prisma");

async function main() {
  const email = process.argv[2];
  const user = await prisma.user.update({
    where: { email },
    data: { role: "ADMIN" },
  });
  console.log("Now admin:", user.email, user.role);
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());