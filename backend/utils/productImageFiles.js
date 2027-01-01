import path from 'node:path';
import { fileURLToPath } from 'node:url';

const backendRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export const productUploadDir = process.env.NODE_ENV === 'test'
  ? path.resolve(process.env.TEST_UPLOAD_DIR || path.join(backendRoot, '..', '.test-uploads', 'products'))
  : path.join(backendRoot, 'uploads', 'products');

// Turns a saved image address into a file in the product upload folder, or null
// when it points anywhere else. Only the file name is taken from the address.
export const resolveProductImageFile = (imagePath, directory = productUploadDir) => {
  if (typeof imagePath !== 'string' || /^https?:/i.test(imagePath)) return null;
  const match = imagePath.replace(/\\/g, '/').match(/(?:^|\/)uploads\/products\/([A-Za-z0-9_-][A-Za-z0-9._-]*)$/);
  return match ? path.join(directory, match[1]) : null;
};
