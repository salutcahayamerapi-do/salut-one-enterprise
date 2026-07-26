import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from '../firebase';

export type StorageFolder =
  | 'student-photo'
  | 'payment-proof'
  | 'module-files'
  | 'receipts'
  | 'documents'
  | 'operator-signature';

export async function uploadFileToStorage(
  folder: StorageFolder,
  fileName: string,
  file: File | Blob
): Promise<{ url: string | null; error: string | null }> {
  try {
    const cleanPath = `${folder}/${Date.now()}_${fileName.replace(/[^a-zA-Z0-9_.-]/g, '_')}`;
    const storageRef = ref(storage, cleanPath);
    await uploadBytes(storageRef, file);
    const url = await getDownloadURL(storageRef);
    return { url, error: null };
  } catch (err: any) {
    console.error('Storage upload error:', err);
    return { url: null, error: err.message || 'Gagal mengunggah berkas ke Firebase Storage' };
  }
}

export async function deleteStorageFile(fileUrl: string): Promise<boolean> {
  try {
    const fileRef = ref(storage, fileUrl);
    await deleteObject(fileRef);
    return true;
  } catch (err) {
    console.warn('Storage delete warning:', err);
    return false;
  }
}
