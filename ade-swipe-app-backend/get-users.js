const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function getUsers() {
  const users = await prisma.user.findMany({
    select: { id: true, email: true }
  });
  console.log('Available users:');
  users.forEach(user => {
    console.log(`ID: ${user.id}, Email: ${user.email}`);
  });
  await prisma.$disconnect();
}

getUsers().catch(console.error);