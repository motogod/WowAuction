import {readFile} from 'node:fs/promises';
import {db} from '../src/lib/db';
const sql=db();
try {await sql.unsafe(await readFile(new URL('../db/schema.sql',import.meta.url),'utf8'));console.log('Database ready');} finally {await sql.end();}
