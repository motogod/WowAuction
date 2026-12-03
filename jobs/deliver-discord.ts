import {db} from '../src/lib/db';
import {discordReady} from '../src/lib/discord';
import {flushDiscordOutbox} from '../src/lib/discord-delivery';
try{
 if(!discordReady())throw Error('Discord is not configured. See docs/DISCORD.md.');
 console.log(`Sent ${await flushDiscordOutbox(100)} Discord reminders.`);
}catch{console.error('Discord delivery unavailable. Check configuration and database.');process.exitCode=1;}
finally{await db().end({timeout:2});}
