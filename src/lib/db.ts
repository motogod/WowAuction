import postgres from 'postgres';
let client: ReturnType<typeof postgres> | undefined;
export function db() { if (!process.env.DATABASE_URL) throw new Error('尚未設定 DATABASE_URL'); return client ??= postgres(process.env.DATABASE_URL, {max:5,connect_timeout:5}); }
