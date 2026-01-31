import CryptoJS from 'crypto-js';
import { config } from '../config';

export const encrypt = (text: string): string => {
  return CryptoJS.AES.encrypt(text, config.encryptionKey).toString();
};

export const decrypt = (ciphertext: string): string => {
  const bytes = CryptoJS.AES.decrypt(ciphertext, config.encryptionKey);
  return bytes.toString(CryptoJS.enc.Utf8);
};
