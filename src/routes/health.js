import{Router}from'express';
const r=Router();
r.get('/',(q,s)=>s.json({
  ok:true,
  name:process.env.APP_NAME||'Faceless GPT',
  time:new Date().toISOString(),
  services:{ai:!!process.env.GROQ_API_KEY,accounts:!!(process.env.SUPABASE_URL&&process.env.SUPABASE_ANON_KEY),cloudHistory:!!(process.env.SUPABASE_URL&&process.env.SUPABASE_ANON_KEY&&process.env.SUPABASE_SERVICE_ROLE_KEY)}
}));
export default r;