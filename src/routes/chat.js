import{Router}from'express';
import{chatCompletion,streamCompletion}from'../services/groq.js';
import{validateMessages}from'../validators/chat.js';
const r=Router();
r.post('/',async(q,s,n)=>{try{const{messages,model,instructions}=validateMessages(q.body);const content=await chatCompletion(messages,model,instructions);s.json({ok:true,message:{role:'assistant',content},model:model||process.env.GROQ_MODEL||'openai/gpt-oss-120b'});}catch(e){n(e);}});
r.post('/stream',async(q,s,n)=>{try{const{messages,model,instructions}=validateMessages(q.body);await streamCompletion(messages,model,instructions,s);}catch(e){if(!s.headersSent)n(e);else s.end();}});
export default r;