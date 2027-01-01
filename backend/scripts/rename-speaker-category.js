// Moves products saved under the old "Speaker" category to "Speakers".
//   node scripts/rename-speaker-category.js           lists them, changes nothing
//   node scripts/rename-speaker-category.js --apply   updates them
import '../config/loadEnvironment.js';
import mongoose from 'mongoose';
import { getDatabaseUri } from '../config/environmentSafety.js';
import { Product } from '../modules/productSchema.js';

const filter = { category: /^speaker$/i };

try {
  await mongoose.connect(getDatabaseUri(), { autoIndex: false, autoCreate: false });
  const products = await Product.find(filter).select('name category').lean();
  console.log(`Database "${mongoose.connection.name}": ${products.length} product(s) in "Speaker".`);
  for (const product of products) console.log(`- ${product._id} ${product.name}`);

  if (process.argv.includes('--apply')) {
    const result = await Product.updateMany(filter, { $set: { category: 'Speakers' } });
    console.log(`Updated ${result.modifiedCount}. Restart the backend to clear cached product lists.`);
  } else if (products.length) {
    console.log('Nothing changed. Run again with --apply to update them.');
  }
} catch (error) {
  console.error('Failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
