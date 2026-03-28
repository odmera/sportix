
import { createClient } from './client';

/**
 * Sube un archivo a un bucket de Supabase Storage y devuelve la URL pública.
 * 
 * @param bucket - El nombre del bucket (ej: 'logos' o 'players').
 * @param path - La ruta interna (ej: 'club-uuid/logo.png').
 * @param file - El archivo File obtenido de un input.
 */
export async function uploadFile(bucket: string, path: string, file: File): Promise<string> {
  const supabase = createClient();
  
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(path, file, {
      upsert: true,
      contentType: file.type,
    });

  if (error) {
    console.error('Error uploading file:', error);
    throw new Error(`No se pudo subir el archivo: ${error.message}`);
  }

  const { data: { publicUrl } } = supabase.storage
    .from(bucket)
    .getPublicUrl(data.path);

  return publicUrl;
}
