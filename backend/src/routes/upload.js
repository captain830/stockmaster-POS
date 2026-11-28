import { Router } from 'express';
import { upload } from '../middleware/upload.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('OWNER', 'MANAGER', 'STOREKEEPER', 'SUPER_ADMIN'),
  upload.single('image'), // The field name in FormData must be 'image'
  asyncHandler(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }
    
    // The URL to access the file (assuming your API is at http://localhost:5000)
    const imageUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    
    res.status(200).json({ 
      success: true, 
      imageUrl,
      filename: req.file.filename 
    });
  })
);

export default router;