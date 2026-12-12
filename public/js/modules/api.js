async function request(url,body,auth=''){
  let response;
  try{response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},body:JSON.stringify(body)});}
  catch{throw new Error('Cannot reach Faceless GPT. Check your internet connection and try again.');}
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||'Request failed with HTTP '+response.status);
  return data;
}
async function get(url,auth=''){
  let response;
  try{response=await fetch(url,{headers:auth?{Authorization:'Bearer '+auth}:{}});}
  catch{throw new Error('Cannot reach the server. Check your internet connection.');}
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||'Request failed with HTTP '+response.status);
  return data;
}
export const api={
  chat:(messages,model,instructions)=>request('/api/chat',{messages,model,instructions}),
  image:prompt=>request('/api/images',{prompt}),
  search:q=>get('/api/search?q='+encodeURIComponent(q)),
  code:expression=>request('/api/code',{expression}),
  auth:(kind,email,password)=>request('/api/auth/'+kind,{email,password}),
  health:()=>get('/api/health'),
  cloudLoad:async token=>(await get('/api/conversations',token)).conversations,
  cloudSave:(items,token)=>Promise.all(items.filter(c=>c.messages?.length).map(c=>fetch('/api/conversations/'+c.id,{method:'PUT',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({title:c.title,messages:c.messages})}))),
  stream:async(messages,model,instructions,onToken,signal)=>{
    let response;
    try{response=await fetch('/api/chat/stream',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages,model,instructions}),signal});}
    catch(e){if(e.name==='AbortError')throw e;throw new Error('Cannot connect to the AI server. Check your connection.');}
    if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(data.error||'AI request failed with HTTP '+response.status);}
    if(!response.body)throw new Error('This browser does not support streamed responses.');
    const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';
    while(true){
      const{done,value}=await reader.read();buffer+=decoder.decode(value||new Uint8Array(),{stream:!done});
      const events=buffer.split(/\r?\n\r?\n/);buffer=events.pop()||'';
      for(const event of events){
        const line=event.split(/\r?\n/).find(x=>x.startsWith('data:'));
        if(!line)continue;const raw=line.slice(5).trim();if(raw==='[DONE]')return;
        let data;try{data=JSON.parse(raw);}catch{continue;}
        if(data.error)throw new Error(data.error);
        if(typeof data.token==='string')onToken(data.token);
      }
      if(done)break;
    }
  }
};