import app from './app.js';
import { env, isFirebaseConfigured, isSupabaseConfigured } from './config/env.js';

app.listen(env.port, () => {
  console.log(`\n🚀 BuyPremiumTools API running on http://localhost:${env.port}`);
  console.log(`   Frontend Origin : ${env.frontendUrl}`);
  console.log(`   Dashboard Origin: ${env.dashboardUrl}`);
  console.log(`   Supabase Ready  : ${isSupabaseConfigured() ? 'YES' : 'NO (configure backend/.env)'}`);
  console.log(`   Firebase Ready  : ${isFirebaseConfigured() ? 'YES' : 'NO (configure backend/.env)'}`);
  console.log(`   Payment Mode    : ${env.payments.mode}\n`);
});
