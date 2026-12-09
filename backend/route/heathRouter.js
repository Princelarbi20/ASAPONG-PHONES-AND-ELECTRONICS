import { healthCheck } from '../utils/healthCheck.js';
import express from 'express';

export const heathRouter = express.Router();

heathRouter.get('/', healthCheck);
