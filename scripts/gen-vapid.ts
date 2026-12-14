// Prints a new VAPID key pair as shell-safe lines (used once by the Supabase deploy workflow).
//   npx tsx scripts/gen-vapid.ts mailto:you@example.com
import { generateVapidKeys } from '../supabase/functions/_shared/webpush';

const keys = await generateVapidKeys(process.argv[2] ?? 'mailto:admin@example.com');
console.log(`VAPID_PUBLIC_KEY=${keys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${keys.privateKey}`);
