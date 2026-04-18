
import { createClient } from './client';

/**
 * REFERENCIA DE POLÍTICAS DE SUPABASE STORAGE (Ejecutar en SQL Editor):
 * 
 * -- Permitir lectura pública
 * CREATE POLICY "Lectura pública" ON storage.objects FOR SELECT TO public USING (bucket_id IN ('clubs', 'players', 'opponents'));
 * 
 * -- Permitir inserción a autenticados
 * CREATE POLICY "Subida autenticada" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id IN ('clubs', 'players', 'opponents'));
 * 
 * -- Permitir actualización a autenticados
 * CREATE POLICY "Edición autenticada" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id IN ('clubs', 'players', 'opponents'));
 * 
 * -- Permitir borrado a autenticados
 * CREATE POLICY "Borrado autenticado" ON storage.objects FOR DELETE TO authenticated USING (bucket_id IN ('clubs', 'players', 'opponents'));
 */

/**
 * Sube un archivo a un bucket de Supabase Storage y devuelve la URL pública.
 * 
 * @param bucket - El nombre del bucket (ej: 'clubs', 'players', 'opponents').
 * @param path - La ruta interna (ej: 'club-uuid/logo.png').
 * @param file - El archivo File obtenido de un input.
 */
export async function uploadFile(bucket: string, path: string, file: File): Promise<string> {
  const supabase = createClient();
  
  // Limpiar el path de caracteres especiales no deseados
  const cleanPath = path.replace(/[^\x00-\x7F]/g, "");

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(cleanPath, file, {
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
