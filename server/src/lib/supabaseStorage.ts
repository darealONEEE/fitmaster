import { createClient, SupabaseClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { env } from '../config/env';

let supabaseAdmin: SupabaseClient | null = null;

function getSupabaseAdmin(): SupabaseClient | null {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) return null;
  if (!supabaseAdmin) {
    supabaseAdmin = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return supabaseAdmin;
}

const localUploadsDir = path.resolve(__dirname, '../../uploads');

export async function uploadProgressPhoto(
  userId: string,
  buffer: Buffer,
  mimeType: string,
  originalName: string
): Promise<string> {
  const ext = path.extname(originalName).toLowerCase();
  const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
  const filePath = `${userId}/${Date.now()}${safeExt}`;

  const client = getSupabaseAdmin();
  if (client) {
    const { error } = await client.storage
      .from(env.supabaseStorageBucket)
      .upload(filePath, buffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (error) {
      throw new Error(`Supabase Storage upload failed: ${error.message}`);
    }

    const { data } = client.storage.from(env.supabaseStorageBucket).getPublicUrl(filePath);
    return data.publicUrl;
  }

  // Fallback to local disk storage when Supabase service key is not configured
  if (!fs.existsSync(localUploadsDir)) {
    fs.mkdirSync(localUploadsDir, { recursive: true });
  }
  const flatName = `${userId}-${Date.now()}${safeExt}`;
  fs.writeFileSync(path.join(localUploadsDir, flatName), buffer);
  return `/uploads/${flatName}`;
}

export async function deleteProgressPhotoAsset(imageUrl: string): Promise<void> {
  const client = getSupabaseAdmin();
  const marker = `/storage/v1/object/public/${env.supabaseStorageBucket}/`;

  if (client && imageUrl.includes(marker)) {
    const objectPath = imageUrl.split(marker)[1];
    if (objectPath) {
      await client.storage.from(env.supabaseStorageBucket).remove([objectPath]);
    }
    return;
  }

  if (imageUrl.startsWith('/uploads/')) {
    const localPath = path.join(localUploadsDir, path.basename(imageUrl));
    if (fs.existsSync(localPath)) {
      fs.unlinkSync(localPath);
    }
  }
}
