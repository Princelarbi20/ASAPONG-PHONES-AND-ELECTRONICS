import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { createUploadFileName } from "../utils/uploadFileName.js";
import { productUploadDir } from "../utils/productImageFiles.js";
import { hasImageSignature } from "../utils/fileSignatures.js";
import { trackLocalUpload } from "../utils/uploadCleanup.js";
import { createCloudinaryMulterStorage, createSignatureInspector } from "../utils/cloudinaryMulterStorage.js";

const uploadDir = productUploadDir;
const allowedImageMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export const inspectImageStream = () => {
  return createSignatureInspector(hasImageSignature, 'image');
};

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const cloudinaryConfigured = process.env.NODE_ENV !== 'test' && Boolean(
  process.env.CLOUDINARY_NAME?.trim() &&
  process.env.CLOUDINARY_API_KEY?.trim() &&
  process.env.CLOUDINARY_API_SECRET?.trim()
);

if (cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
  });
}

const cloudinaryStorage = cloudinaryConfigured
  ? createCloudinaryMulterStorage({ cloudinary, folder: 'products', inspectStream: inspectImageStream })
  : null;

const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const filename = createUploadFileName(file.mimetype);
    trackLocalUpload(req, path.join(uploadDir, filename));
    cb(null, filename);
  },
});

export const upload = multer({
  storage: cloudinaryStorage || diskStorage,
  limits: { fileSize: 5 * 1024 * 1024, files: 16, fields: 40, parts: 60, fieldSize: 256 * 1024 },
  fileFilter: (req, file, cb) => {
    if (allowedImageMimeTypes.has(file.mimetype)) {
      cb(null, true);
      return;
    }
    const error = new Error("Only JPEG, PNG, and WebP images are allowed.");
    error.statusCode = 400;
    cb(error);
  },
});
