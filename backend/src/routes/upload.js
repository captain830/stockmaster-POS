import { Router } from 'express';
import { upload, uploadToCloudinary } from '../middleware/upload.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('OWNER', 'MANAGER', 'STOREKEEPER', 'SUPER_ADMIN'),
  upload.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    // Upload the buffer directly to Cloudinary
    const result = await uploadToCloudinary(req.file.buffer);
    
    res.json({
      success: true,
      imageUrl: result.secure_url, // This is the permanent URL
      publicId: result.public_id,
    });
  })
);

export default router;