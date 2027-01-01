import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyToken } from './verifyToken.js';
import { refreshToken } from './refreshToken.js';
import isAdmin from './isAdmin.js';

const defaultRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads');
const imageFile = /\.(?:jpe?g|jpe|jfif|pjpeg|png|webp)$/i;
const notFound = (req, res) => res.status(404).json({ success: false, message: 'File not found.' });

// Only the two known folders are served. Publishing the whole uploads folder let
// addresses such as /uploads/%63ertificates/... reach private certificates.
export const createUploadedFilesRouter = (root = defaultRoot) => {
  const router = express.Router();

  router.use('/certificates', verifyToken, refreshToken, isAdmin, express.static(path.join(root, 'certificates'), {
    index: false,
    redirect: false,
    setHeaders: (res, filePath) => {
      res.setHeader('Cache-Control', 'private, no-store');
      if (/\.pdf$/i.test(filePath)) {
        res.setHeader('Content-Type', 'application/pdf');
        return;
      }
      // Anything else is downloaded, never opened as a page.
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Disposition', 'attachment');
    },
  }));

  router.use('/products', (req, res, next) => (imageFile.test(req.path) ? next() : notFound(req, res)),
    express.static(path.join(root, 'products'), { index: false, redirect: false }));

  router.use(notFound);
  return router;
};
