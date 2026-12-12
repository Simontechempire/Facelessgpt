import{api}from'./modules/api.js';
import{store}from'./modules/store.js';
import{renderMessage}from'./modules/ui.js';
const $=s=>document.querySelector(s),input=$('#prompt');
const RULES_KEY='faceless-gpt-rules',THEME_KEY='faceless-gpt-theme';
let busy=false,attachment=null,aborter=null,token=localStorage.getItem('fgpt-token')||'',toastTimer=null;
const rules=()=>localStorage.getItem(RULES_KEY)||'';
function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),4200);}
function setStatus(state,label){const el=$('#serviceStatus');el.className='status '+state;el.innerHTML='<i></i>'+label;}
function addActions(row,message){if(message.role!=='assistant')return;const actions=document.createElement('div');actions.className='message-actions';const copy=document.createElement('button');copy.textContent='▢ Copy';copy.onclick=async()=>{try{await navigator.clipboard.writeText(message.content||'');toast('Answer copied.');}catch{toast('Copy is unavailable in this browser.');}};actions.append(copy);const bubble=row.querySelector('.bubble');if(bubble)bubble.append(actions);else row.append(actions);}
function draw(){
 const chat=store.current(),messages=chat?.messages||[];
 $('#messages').replaceChildren();
 messages.forEach(m=>{const row=renderMessage(m);addActions(row,m);$('#messages').append(row);});
 $('#welcome').hidden=messages.length>0;
 renderHistory();
 $('#chat').scrollTop=$('#chat').scrollHeight;
}
function renderHistory(){
 const el=$('#history');el.replaceChildren();
 store.list().forEach(c=>{
  const row=document.createElement('div');row.className='history-row';
  const open=document.createElement('button');open.className='history-item'+(c.id===store.currentId()?' active':'');open.textContent=c.title||'New chat';open.onclick=()=>{store.activate(c.id);draw();closeSidebar();};
  const del=document.createElement('button');del.className='history-delete';del.textContent='×';del.title='Delete conversation';del.onclick=e=>{e.stopPropagation();if(confirm('Delete this conversation from this browser?')){store.remove(c.id);draw();}};
  row.append(open,del);el.append(row);
 });
}
function closeSidebar(){$('#sidebar').classList.remove('open');$('#scrim').classList.remove('show');}
function openSidebar(){$('#sidebar').classList.add('open');$('#scrim').classList.add('show');}
function fresh(){if(busy)return toast('Stop the current response before starting a new chat.');store.create();draw();input.focus();closeSidebar();}
function setBusy(value){busy=value;$('#send').hidden=value;$('#stop').hidden=!value;$('#send').disabled=value;}
function showError(message){const row=document.createElement('article');row.className='message assistant';const b=document.createElement('div');b.className='bubble';b.textContent='I could not complete that request: '+message;row.append(b);$('#messages').append(row);$('#welcome').hidden=true;$('#chat').scrollTop=$('#chat').scrollHeight;}
async function send(){
 const text=input.value.trim();if((!text&&!attachment)||busy)return;
 const chat=store.current()||store.create(),user={role:'user',content:text||'Please describe the attached image.'};
 if(attachment)user.imageData=attachment;
 store.add(user);input.value='';input.style.height='auto';attachment=null;$('#attachmentPreview').textContent='';draw();
 setBusy(true);aborter=new AbortController();
 const pending=document.createElement('article');pending.className='message assistant';const bubble=document.createElement('div');bubble.className='bubble';bubble.textContent='Thinking…';pending.append(bubble);$('#messages').append(pending);
 let answer='';
 try{
  const outgoing=chat.messages.slice(-40).filter(m=>m&&['user','assistant'].includes(m.role)&&typeof m.content==='string').map(m=>({role:m.role,content:m.content,...(m.role==='user'&&typeof m.imageData==='string'?{imageData:m.imageData}:{})}));
  if(!outgoing.some(m=>m.role==='user'))throw new Error('Your message could not be prepared. Start a new chat and try again.');
  await api.stream(outgoing,$('#model').value,rules(),part=>{answer+=part;bubble.textContent=answer;$('#chat').scrollTop=$('#chat').scrollHeight;},aborter.signal);
  pending.remove();
  if(answer.trim())store.add({role:'assistant',content:answer});
  else throw new Error('The AI returned an empty response. Check your selected model.');
  draw();
 }catch(error){
  pending.remove();
  if(error.name==='AbortError'){if(answer.trim()){store.add({role:'assistant',content:answer+'\n\n[Response stopped.]'});draw();}else toast('Response stopped.');}
  else{showError(error.message);toast(error.message);}
 }finally{aborter=null;setBusy(false);input.focus();}
}
function stop(){if(aborter)aborter.abort();}
async function generateImage(){
 const prompt=input.value.trim();if(prompt.length<3)return toast('Describe the image you want to create first.');if(busy)return;
 const chat=store.current()||store.create();store.add({role:'user',content:'Create an image: '+prompt});input.value='';draw();setBusy(true);
 try{const result=await api.image(prompt);store.add({role:'assistant',content:'Image generated. Open it to view or save.',imageUrl:result.imageUrl});draw();}
 catch(e){showError(e.message);toast(e.message);}finally{setBusy(false);}
}
async function search(){
 const query=input.value.trim();if(query.length<2)return toast('Enter a search topic first.');if(busy)return;
 const chat=store.current()||store.create();store.add({role:'user',content:'Search for: '+query});input.value='';draw();setBusy(true);
 try{const data=await api.search(query);const result=(data.results||[]).map((item,i)=>(i+1)+'. '+item.title+'\n'+item.snippet+'\n'+item.url).join('\n\n')||'No results found.';store.add({role:'assistant',content:'## Search results\n\n'+result+'\n\n*Search provider: Wikipedia.*'});draw();}
 catch(e){showError(e.message);toast(e.message);}finally{setBusy(false);}
}
async function calculate(){
 const expression=input.value.trim();if(!expression)return toast('Enter a mathematical expression first.');if(busy)return;
 const chat=store.current()||store.create();store.add({role:'user',content:'Calculate: '+expression});input.value='';draw();
 try{const result=await api.code(expression);store.add({role:'assistant',content:'**Result:** '+result.result});draw();}
 catch(e){showError(e.message);toast(e.message);}
}
function voice(){
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Recognition)return toast('Voice input is not supported in this browser.');
 const recognition=new Recognition();recognition.lang='en-NG';recognition.interimResults=false;
 recognition.onresult=e=>{input.value=e.results[0][0].transcript;input.focus();input.dispatchEvent(new Event('input'));};
 recognition.onerror=()=>toast('Voice input failed. Check microphone permission.');
 recognition.start();
}
function exportChats(){
 const data=JSON.stringify(store.list(),null,2),blob=new Blob([data],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='faceless-gpt-conversations.json';a.click();URL.revokeObjectURL(url);toast('Conversation export prepared.');
}
function openRules(){ $('#instructions').value=rules();$('#rulesCount').textContent=$('#instructions').value.length+' / 4000';$('#rulesDialog').showModal();}
function setupTheme(){const theme=localStorage.getItem(THEME_KEY)||'dark';document.documentElement.dataset.theme=theme;}
function setupAuth(){
 if(!token){$('#accountState').textContent='Personal workspace';return;}
 $('#accountState').textContent='Signed in · cloud sync';
 store.setOnChange(items=>api.cloudSave(items,token));
 api.cloudLoad(token).then(rows=>{store.importCloud(rows);draw();}).catch(e=>{if(/session|sign in/i.test(e.message)){localStorage.removeItem('fgpt-token');token='';$('#accountState').textContent='Personal workspace';}else toast('Cloud history: '+e.message);});
}
$('#send').onclick=send;$('#stop').onclick=stop;$('#image').onclick=generateImage;$('#search').onclick=search;$('#calc').onclick=calculate;$('#mic').onclick=voice;
input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}};
input.oninput=()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,180)+'px';};
$('#newChat').onclick=fresh;$('#openSidebar').onclick=openSidebar;$('#closeSidebar').onclick=closeSidebar;$('#scrim').onclick=closeSidebar;
document.querySelectorAll('[data-prompt]').forEach(button=>button.onclick=()=>{input.value=button.dataset.prompt;send();});
$('#attach').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
 const file=e.target.files?.[0];if(!file)return;
 if(!['image/png','image/jpeg','image/webp'].includes(file.type))return toast('Choose a PNG, JPG or WebP image.');
 if(file.size>5*1024*1024)return toast('Image must be smaller than 5 MB.');
 attachment=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});
 $('#attachmentPreview').textContent='Image attached · '+file.name;$('#file').value='';
};
$('#openRules').onclick=openRules;$('#openRulesComposer').onclick=openRules;$('#rulesClose').onclick=()=>$('#rulesDialog').close();
$('#instructions').oninput=()=>$('#rulesCount').textContent=$('#instructions').value.length+' / 4000';
$('#rulesForm').onsubmit=e=>{e.preventDefault();localStorage.setItem(RULES_KEY,$('#instructions').value.trim());$('#rulesDialog').close();toast('Your custom rules have been saved.');};
$('#clearRules').onclick=()=>{$('#instructions').value='';$('#rulesCount').textContent='0 / 4000';};
$('#loginOpen').onclick=()=>$('#authDialog').showModal();$('#topLogin').onclick=()=>$('#authDialog').showModal();$('#authClose').onclick=()=>$('#authDialog').close();
$('#authForm').onsubmit=async e=>{
 e.preventDefault();$('#authMessage').textContent='Signing in…';
 try{const data=await api.auth('login',$('#email').value,$('#password').value);token=data.session.access_token;localStorage.setItem('fgpt-token',token);store.setOnChange(items=>api.cloudSave(items,token));const rows=await api.cloudLoad(token);store.importCloud(rows);$('#accountState').textContent='Signed in · cloud sync';$('#authDialog').close();toast('Signed in. Cloud history is connected.');draw();}
 catch(error){$('#authMessage').textContent=error.message;}
};
$('#signup').onclick=async()=>{
 if(!$('#email').value||!$('#password').value)return $('#authMessage').textContent='Enter your email and password first.';
 $('#authMessage').textContent='Creating account…';
 try{await api.auth('signup',$('#email').value,$('#password').value);$('#authMessage').textContent='Account created. Check your email if verification is enabled, then sign in.';}
 catch(error){$('#authMessage').textContent=error.message;}
};
$('#exportAll').onclick=exportChats;
$('#clearHistory').onclick=()=>{if(!store.list().length)return toast('There are no chats to clear.');if(confirm('Clear all conversations stored in this browser?')){store.clear();draw();}};
$('#themeToggle').onclick=()=>{const next=document.documentElement.dataset.theme==='light'?'dark':'light';localStorage.setItem(THEME_KEY,next);document.documentElement.dataset.theme=next;};
$('#explore').onclick=()=>{closeSidebar();if(!store.current()?.messages?.length)$('#welcome').scrollIntoView({behavior:'smooth'});else fresh();};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();fresh();}if(e.key==='Escape')closeSidebar();});
setupTheme();draw();setupAuth();
api.health().then(data=>{if(data.services?.ai)setStatus('ok','AI service ready');else setStatus('bad','AI key missing');}).catch(()=>setStatus('bad','Server unavailable'));
