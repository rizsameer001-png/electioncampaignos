// src/utils/cloudinaryUpload.js
import { uploadToCloudinary } from '../services/cloudinaryService.js';

export async function uploadPhotoToCloudinary(fileOrDataUrl, options = {}) {
  const result = await uploadToCloudinary(fileOrDataUrl, {
    folder: 'election_os/volunteers',
    ...options
  });
  return result;
}
