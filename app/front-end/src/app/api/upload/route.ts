import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  api_key: process.env.CLOUDINARY_API_KEY,
  secure: true,
});

// Under Docker Compose, the Next.js server reaches Django by its service name.
const backend = (process.env.BACKEND_ORIGIN || 'http://back-end:8000').replace(/\/$/, '');

// Cloudinary's free plan refuses images over 10 MB. Base64 makes a file a third longer.
const maxLength = Math.ceil((10 * 1024 * 1024 * 4) / 3) + 100;
const imageData = /^data:image\/(png|jpe?g|gif|webp);base64,/;

const fail = (error: string, status: number) => Response.json({ error }, { status });

async function isSignedIn(req: Request) {
  const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return false;
  const response = await fetch(`${backend}/api/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
    cache: 'no-store',
  });
  return response.ok;
}

async function POST(req: Request) {
  try {
    if (!(await isSignedIn(req))) return fail('Sign in to upload a picture.', 401);
  } catch (error) {
    return fail('The server can’t be reached.', 503);
  }

  if (Number(req.headers.get('content-length')) > maxLength + 100) return fail('The picture is too large.', 413);
  const { file } = await req.json().catch(() => ({}));
  // Cloudinary would also accept an address and download whatever is there.
  if (typeof file !== 'string' || !imageData.test(file)) return fail('Choose a JPG, PNG, GIF or WebP picture.', 400);
  if (file.length > maxLength) return fail('The picture is too large.', 413);

  try {
    const uploadedResponse = await cloudinary.uploader.upload(file, {
      upload_preset: 'ml_default',
      invalidate: true,
      resource_type: 'image',
      folder: 'profile',
      use_filename: true,
    });
    return Response.json({ url: uploadedResponse.secure_url }, { status: 201 });
  } catch (error) {
    return fail('The picture couldn’t be uploaded.', 502);
  }
}

export { POST };
