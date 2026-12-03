import {db} from '../src/lib/db';
const sql=db();
try{await sql`SELECT 1`;console.log('PostgreSQL connection OK');}
catch{console.error('PostgreSQL connection unavailable; verify DATABASE_URL and database network access.');process.exitCode=1;}
finally{await sql.end({timeout:2});}
