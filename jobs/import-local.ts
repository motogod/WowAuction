import {readFile} from 'node:fs/promises';
import {db} from '../src/lib/db';
import {saveSnapshots,saveItems,loadSnapshots,loadItems} from '../src/lib/storage';
const sql=db();
try {
 process.env.STORAGE_DRIVER='file';
 const snapshots=await loadSnapshots();
 if(!snapshots.length)throw Error('No local snapshots to import');
 const items=await loadItems();
 await sql.unsafe(await readFile(new URL('../db/schema.sql',import.meta.url),'utf8'));
 process.env.STORAGE_DRIVER='postgres';
 await saveSnapshots(snapshots);await saveItems(items);
 console.log(`Imported ${snapshots.length} markets and ${items.length} cached items into PostgreSQL. Local files preserved.`);
} catch {console.error('Import failed; verify database connectivity and local snapshot files. Local files preserved.');process.exitCode=1;}
finally{await sql.end({timeout:2});}
