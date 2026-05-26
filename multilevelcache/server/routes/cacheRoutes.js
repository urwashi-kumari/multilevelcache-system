import express from 'express';
import {
  putKey,
  getKey,
  deleteKey,
  resetCache,
  getStats,
  setPolicy,
  simulateRequests,
} from '../controllers/cacheController.js';

const router = express.Router();

router.put('/put', putKey);
router.get('/get/:key', getKey);
router.delete('/delete/:key', deleteKey);
router.post('/reset', resetCache);
router.get('/stats', getStats);
router.post('/policy', setPolicy);
router.post('/simulate', simulateRequests);

export default router;
