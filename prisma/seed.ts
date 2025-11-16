import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // ---------- Create Super Admin ----------
  const superAdminEmail = 'shakot@example.com';
  const password = 'hoes1234@loyal';

  const hashedPassword = await bcrypt.hash(password, 10);

  const existingUser = await prisma.user.findUnique({
    where: { email: superAdminEmail },
  });

  let superAdminId: string;

  if (!existingUser) {
    const superAdmin = await prisma.user.create({
      data: {
        name: 'Shakot',
        email: superAdminEmail,
        password: hashedPassword,
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
      },
    });
    superAdminId = superAdmin.id;
    console.log('Super admin created:', superAdmin.email);
  } else {
    superAdminId = existingUser.id;
    console.log('Super admin already exists:', existingUser.email);
  }

  const hospitalsData = [
    { name: 'Juba Teaching Hospital', address: 'Juba, Central Equatoria' },
    { name: 'Rumbek Hospital', address: 'Rumbek, Lakes State' },
    { name: 'Malakal Hospital', address: 'Malakal, Upper Nile' },
    { name: 'Wau Hospital', address: 'Wau, Western Bahr el Ghazal' },
    { name: 'Bor Hospital', address: 'Bor, Jonglei State' },
  ];

  for (const hospital of hospitalsData) {
    const existingHospital = await prisma.hospital.findFirst({
      where: { name: hospital.name },
    });

    if (!existingHospital) {
      const createdHospital = await prisma.hospital.create({
        data: {
          ...hospital,
          admins: {
            connect: { id: superAdminId },
          },
        },
      });
      console.log('Hospital created:', createdHospital.name);
    } else {
      console.log('Hospital already exists:', existingHospital.name);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
