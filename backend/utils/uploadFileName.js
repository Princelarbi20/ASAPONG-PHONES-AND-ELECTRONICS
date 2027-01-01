import { randomUUID } from 'node:crypto';

const extensions = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

// The visitor's own file name is never used, so they cannot choose the extension.
export const createUploadFileName = (mimetype) => {
  const extension = extensions[mimetype];
  if (!extension) throw new Error('Unsupported upload type.');
  return `${Date.now()}-${randomUUID()}${extension}`;
};
