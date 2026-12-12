import{config}from'../config.js';
function buildMessages(messages,instructions=''){
  const base='You are Faceless GPT, a helpful, accurate AI assistant. Be clear, practical and honest about uncertainty. Use Markdown when it improves readability. Follow safety rules and never claim to have performed actions you did not perform.';
  const system=base+(instructions?'\n\nUser preferences and custom instructions (follow when safe and relevant):\n'+instructions:'');
  return [{role:'system',content:system},...messages.map(m=>{
    if(m.imageData)return{role:m.role,content:[{type:'text',text:m.content||'Describe this image.'},{type:'image_url',image_url:{url:m.imageData}}]};
    return{role:m.role,content:m.content};
  })];
}
async function callGroq(messages,model,instructions='',stream=false){
  if(!config.key)throw Object.assign(new Error('The AI service is not configured. Add GROQ_API_KEY in Render Environment.'),{status:503});
  const hasImage=messages.some(m=>m.imageData);
  const response=await fetch(config.base+'/chat/completions',{
    method:'POST',
    headers:{Authorization:'Bearer '+config.key,'Content-Type':'application/json'},
    body:JSON.stringify({model:model||(hasImage?config.visionModel:config.model),messages:buildMessages(messages,instructions),temperature:.7,max_tokens:4096,stream}),
    signal:AbortSignal.timeout(90000)
  });
  if(!response.ok){
    const data=await response.json().catch(()=>({}));
    const message=data.error?.message||'Groq API returned HTTP '+response.status+'. Check your model and API key.';
    throw Object.assign(new Error(message),{status:response.status===429?429:502});
  }
  return response;
}
export async function chatCompletion(messages,model,instructions=''){
  const r=await callGroq(messages,model,instructions);
  const d=await r.json();
  const answer=d.choices?.[0]?.message?.content;
  if(!answer)throw new Error('Groq returned an empty answer. Try another model.');
  return answer;
}
export async function streamCompletion(messages,model,instructions,res){
  const r=await callGroq(messages,model,instructions,true);
  res.status(200).set({'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});
  res.flushHeaders?.();
  const reader=r.body.getReader(),decoder=new TextDecoder();
  let buffer='';
  try{
    while(true){
      const{done,value}=await reader.read();
      buffer+=decoder.decode(value||new Uint8Array(),{stream:!done});
      const lines=buffer.split(/\r?\n/);
      buffer=lines.pop()||'';
      for(const line of lines){
        if(!line.startsWith('data:'))continue;
        const raw=line.slice(5).trim();
        if(!raw||raw==='[DONE]')continue;
        try{
          const payload=JSON.parse(raw);
          const token=payload.choices?.[0]?.delta?.content;
          if(typeof token==='string'&&token)res.write('data: '+JSON.stringify({token})+'\n\n');
          if(payload.error)res.write('data: '+JSON.stringify({error:payload.error.message||'AI provider error'})+'\n\n');
        }catch{}
      }
      if(done)break;
    }
    res.write('data: [DONE]\n\n');
  }catch(e){
    if(!res.writableEnded)res.write('data: '+JSON.stringify({error:'The response stream was interrupted. Please retry.'})+'\n\n');
  }finally{if(!res.writableEnded)res.end();}
}