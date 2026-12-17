import { v2 as cloudinary } from 'cloudinary';

const cloudinaryConfig = { secure: true };

if (process.env.CLOUDINARY_CLOUD_NAME) cloudinaryConfig.cloud_name = process.env.CLOUDINARY_CLOUD_NAME;
if (process.env.CLOUDINARY_API_KEY) cloudinaryConfig.api_key = process.env.CLOUDINARY_API_KEY;
if (process.env.CLOUDINARY_API_SECRET) cloudinaryConfig.api_secret = process.env.CLOUDINARY_API_SECRET;

cloudinary.config(cloudinaryConfig);

export default cloudinary;

export async function uploadImage(file, options = {}) {
  const { folder = 'villageconnect', ...rest } = options;
  return cloudinary.uploader.upload(file, {
    folder,
    resource_type: 'image',
    allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    max_bytes: 10 * 1024 * 1024,
    transformation: [{ quality: 'auto', fetch_format: 'auto' }],
    ...rest,
  });
}

export async function uploadVideo(file, options = {}) {
  const { folder = 'villageconnect/videos', ...rest } = options;
  return cloudinary.uploader.upload(file, {
    folder,
    resource_type: 'video',
    allowed_formats: ['mp4', 'mov', 'avi', 'webm'],
    max_bytes: 100 * 1024 * 1024,
    ...rest,
  });
}

export async function deleteMedia(publicId, resourceType = 'image') {
  return cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
}

export function getOptimizedUrl(publicId, options = {}) {
  return cloudinary.url(publicId, {
    secure: true,
    quality: 'auto',
    fetch_format: 'auto',
    ...options,
  });
}
