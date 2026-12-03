import {readFile} from 'node:fs/promises';
import {db} from '../src/lib/db';
const sql=db();
try{
 const schema=await readFile(new URL('../db/schema.sql',import.meta.url),'utf8');
 const start=schema.indexOf('-- OAuth state is short lived');
 if(start<0)throw Error('Discord schema missing');
 await sql.unsafe(schema.slice(start));
 console.log('Discord tables ready');
}finally{await sql.end({timeout:2});}
