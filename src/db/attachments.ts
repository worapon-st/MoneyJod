import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';

const MAX_SIDE = 1600;

function dir() {
  const d = new Directory(Paths.document, 'attachments');
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  return d;
}

export function isOwned(uri: string | null | undefined): boolean {
  if (!uri || Platform.OS === 'web') return false;
  return uri.startsWith(dir().uri);
}

/**
 * Resize + compress a picked image and keep it in app storage.
 * Returns the stored URI (web keeps the picker's data/blob URI).
 */
export async function importImage(uri: string, width?: number, height?: number): Promise<string> {
  const ctx = ImageManipulator.manipulate(uri);
  const big = Math.max(width ?? 0, height ?? 0);
  if (big > MAX_SIDE) {
    ctx.resize((width ?? 0) >= (height ?? 0) ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const ref = await ctx.renderAsync();
  const out = await ref.saveAsync({ compress: 0.75, format: SaveFormat.JPEG });
  if (Platform.OS === 'web') return out.uri;
  const target = new File(dir(), `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`);
  new File(out.uri).moveSync(target);
  return target.uri;
}

export function deleteImage(uri: string | null | undefined) {
  if (!isOwned(uri)) return;
  try {
    const f = new File(uri!);
    if (f.exists) f.delete();
  } catch {
    // already gone
  }
}

export function deleteAllImages() {
  if (Platform.OS === 'web') return;
  const d = dir();
  for (const item of d.list()) {
    try {
      item.delete();
    } catch {
      // ignore
    }
  }
}
