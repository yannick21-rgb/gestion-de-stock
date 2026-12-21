import * as SecureStore from 'expo-secure-store';

const ADMIN_USERNAME_KEY = 'admin_username';
const ADMIN_PASSWORD_KEY = 'admin_password';
const ADMIN_SALT_KEY = 'admin_password_salt';
const IS_SETUP_KEY = 'admin_setup_done';
const SESSION_KEY = 'admin_session_active';

const DEFAULT_USERNAME = 'admin';
const DEFAULT_PASSWORD = 'admin123';

const sha256 = (ascii) => {
  const rightRotate = (v, a) => (v >>> a) | (v << (32 - a));
  const maxWord = Math.pow(2, 32);
  let result = '';
  const words = [];
  const bitLength = ascii.length * 8;
  let hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const k = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  ascii += '\x80';
  while (ascii.length % 64 !== 56) ascii += '\x00';
  for (let i = 0; i < ascii.length; i += 1) {
    const c = ascii.charCodeAt(i);
    if (c > 255) return null;
    words[i >> 2] |= c << ((3 - (i % 4)) * 8);
  }
  words[words.length] = bitLength / maxWord;
  words[words.length] = bitLength;
  for (let j = 0; j < words.length;) {
    const w = words.slice(j, j + 16);
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i += 1) {
      const w15 = w[i - 15] || 0;
      const w2 = w[i - 2] || 0;
      const s0 = rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
      const s1 = rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);
      w[i] = i < 16 ? w[i] : (((w[i - 16] + s0 + w[i - 7] + s1) | 0) >>> 0);
      const s2 = rightRotate(hash[0], 2) ^ rightRotate(hash[0], 13) ^ rightRotate(hash[0], 22);
      const maj = (hash[0] & hash[1]) ^ (hash[0] & hash[2]) ^ (hash[1] & hash[2]);
      const t2 = (s2 + maj) | 0;
      const s3 = rightRotate(hash[4], 6) ^ rightRotate(hash[4], 11) ^ rightRotate(hash[4], 25);
      const ch = (hash[4] & hash[5]) ^ (~hash[4] & hash[6]);
      const t1 = ((hash[7] + s3 + ch + k[i] + w[i]) | 0) >>> 0;
      hash = [(t1 + t2) | 0, hash[0], hash[1], hash[2], (hash[3] + t1) | 0, hash[4], hash[5], hash[6]];
    }
    for (let i = 0; i < 8; i += 1) hash[i] = (hash[i] + oldHash[i]) | 0;
    j += 16;
  }
  for (let i = 0; i < 8; i += 1) {
    for (let j = 3; j + 1; j -= 1) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
};

const randomSalt = () => `${Date.now().toString(36)}${Math.random().toString(36).substring(2, 14)}`;

const hashPassword = (password, salt) => sha256(`${salt}::${password}`);

const verifyPassword = (password, storedHash, salt) => {
  if (!storedHash || !salt) return false;
  const computed = hashPassword(password, salt);
  if (!computed || computed.length !== storedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.length; i += 1) diff |= computed.charCodeAt(i) ^ storedHash.charCodeAt(i);
  return diff === 0;
};

export const setupAdminAccount = async () => {
  const isSetup = await SecureStore.getItemAsync(IS_SETUP_KEY);
  if (isSetup) {
    await migratePlaintextPassword();
    return;
  }
  const salt = randomSalt();
  await SecureStore.setItemAsync(ADMIN_USERNAME_KEY, DEFAULT_USERNAME);
  await SecureStore.setItemAsync(ADMIN_SALT_KEY, salt);
  await SecureStore.setItemAsync(ADMIN_PASSWORD_KEY, hashPassword(DEFAULT_PASSWORD, salt));
  await SecureStore.setItemAsync(IS_SETUP_KEY, 'true');
};

const migratePlaintextPassword = async () => {
  const salt = await SecureStore.getItemAsync(ADMIN_SALT_KEY);
  if (salt) return;
  const stored = await SecureStore.getItemAsync(ADMIN_PASSWORD_KEY);
  if (!stored) return;
  if (/^[0-9a-f]{64}$/.test(stored)) return;
  const newSalt = randomSalt();
  await SecureStore.setItemAsync(ADMIN_SALT_KEY, newSalt);
  await SecureStore.setItemAsync(ADMIN_PASSWORD_KEY, hashPassword(stored, newSalt));
};

export const getAdminUsername = async () => {
  return await SecureStore.getItemAsync(ADMIN_USERNAME_KEY);
};

export const login = async (username, password) => {
  await migratePlaintextPassword();
  const storedUsername = await SecureStore.getItemAsync(ADMIN_USERNAME_KEY);
  const storedHash = await SecureStore.getItemAsync(ADMIN_PASSWORD_KEY);
  const salt = await SecureStore.getItemAsync(ADMIN_SALT_KEY);
  if (username === storedUsername && verifyPassword(password, storedHash, salt)) {
    return { success: true };
  }
  return { success: false, message: 'Identifiant ou mot de passe incorrect' };
};

export const changePassword = async (currentPassword, newPassword) => {
  await migratePlaintextPassword();
  const storedHash = await SecureStore.getItemAsync(ADMIN_PASSWORD_KEY);
  const salt = await SecureStore.getItemAsync(ADMIN_SALT_KEY);
  if (!verifyPassword(currentPassword, storedHash, salt)) {
    return { success: false, message: 'Mot de passe actuel incorrect' };
  }
  if (!newPassword || newPassword.length < 6) {
    return { success: false, message: 'Le nouveau mot de passe doit contenir au moins 6 caractères' };
  }
  const newSalt = randomSalt();
  await SecureStore.setItemAsync(ADMIN_SALT_KEY, newSalt);
  await SecureStore.setItemAsync(ADMIN_PASSWORD_KEY, hashPassword(newPassword, newSalt));
  return { success: true };
};

export const changeUsername = async (currentPassword, newUsername) => {
  await migratePlaintextPassword();
  const storedHash = await SecureStore.getItemAsync(ADMIN_PASSWORD_KEY);
  const salt = await SecureStore.getItemAsync(ADMIN_SALT_KEY);
  if (!verifyPassword(currentPassword, storedHash, salt)) {
    return { success: false, message: 'Mot de passe actuel incorrect' };
  }
  const cleaned = (newUsername || '').trim();
  if (!cleaned) {
    return { success: false, message: "Le nouvel identifiant est requis" };
  }
  await SecureStore.setItemAsync(ADMIN_USERNAME_KEY, cleaned);
  return { success: true };
};

export const setSessionActive = async () => {
  await SecureStore.setItemAsync(SESSION_KEY, 'true');
};

export const clearSession = async () => {
  await SecureStore.deleteItemAsync(SESSION_KEY);
};

export const isSessionActive = async () => {
  const value = await SecureStore.getItemAsync(SESSION_KEY);
  return value === 'true';
};
