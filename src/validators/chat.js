export function validateMessages(body){
  const a=body?.messages;
  if(!Array.isArray(a)||!a.length||a.length>40)throw Object.assign(new Error('Send 1–40 messages.'),{status:400});
  const messages=a.map(m=>{
    if(!['user','assistant'].includes(m?.role)||typeof m.content!=='string')throw Object.assign(new Error('Invalid message.'),{status:400});
    const clean={role:m.role,content:m.content.slice(0,18000)};
    if(m.imageData){
      if(m.role!=='user'||typeof m.imageData!=='string'||!/^data:image\/(png|jpeg|webp);base64,/.test(m.imageData)||m.imageData.length>7_000_000)throw Object.assign(new Error('Unsupported image or image too large (max about 5 MB).'),{status:400});
      clean.imageData=m.imageData;
    }
    return clean;
  });
  if(!messages.some(m=>m.role==='user'))throw Object.assign(new Error('A user message is required.'),{status:400});
  const instructions=typeof body.instructions==='string'?body.instructions.trim().slice(0,4000):'';
  return {messages, instructions, model:typeof body.model==='string'?body.model.slice(0,100):undefined};
}