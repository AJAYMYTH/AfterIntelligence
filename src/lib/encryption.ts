import crypto from 'node:crypto';

/**
 * Encrypts a string using AES-256-GCM.
 * @param text The text to encrypt
 * @param hexKey A 64-character hex string representing the 32-byte key
 * @returns Base64 string of IV (12 bytes) + Auth Tag (16 bytes) + Ciphertext
 */
export function encryptAES(text: string, hexKey: string): string {
  const key = Buffer.from(hexKey, 'hex');
  if (key.length !== 32) {
    throw new Error('Encryption key must be a 64-character hex string (32 bytes).');
  }

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  
  const encrypted = Buffer.concat([
    cipher.update(text, 'utf8'),
    cipher.final()
  ]);
  
  const authTag = cipher.getAuthTag();

  // Combine IV (12), Auth Tag (16), and Ciphertext into one buffer
  const combined = Buffer.concat([iv, authTag, encrypted]);
  return combined.toString('base64');
}

/**
 * Decrypts a string using AES-256-GCM.
 * @param encryptedBase64 The base64 encrypted string
 * @param hexKey A 64-character hex string representing the 32-byte key
 * @returns Decrypted plain text
 */
export function decryptAES(encryptedBase64: string, hexKey: string): string {
  const key = Buffer.from(hexKey, 'hex');
  if (key.length !== 32) {
    throw new Error('Encryption key must be a 64-character hex string (32 bytes).');
  }

  const combined = Buffer.from(encryptedBase64, 'base64');
  
  // Extract IV (first 12 bytes), Auth Tag (next 16 bytes), and Ciphertext
  const iv = combined.subarray(0, 12);
  const authTag = combined.subarray(12, 28);
  const ciphertext = combined.subarray(28);

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final()
  ]);

  return decrypted.toString('utf8');
}
