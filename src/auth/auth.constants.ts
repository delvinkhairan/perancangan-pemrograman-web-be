// src/auth/auth.constants.ts
export const JWT_SECRET =
  process.env.JWT_SECRET ?? 'dev-secret-ganti-di-produksi';
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '1d';
