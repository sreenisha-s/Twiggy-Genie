import { seedDatabase } from '../prisma/seed.js';

seedDatabase()
  .then((res) => {
    console.log('Import successful:', res);
    process.exit(0);
  })
  .catch((err) => {
    console.error('Import failed:', err);
    process.exit(1);
  });
