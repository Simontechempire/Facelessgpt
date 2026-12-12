const KEY='faceless-gpt-history';let chats=[];try{chats=JSON.parse(localStorage.getItem(KEY)||'[]');}catch{}
let active=chats[0]?.id||null,onChange=null;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(chats));}catch{}if(onChange)Promise.resolve(onChange(chats)).catch(()=>{});};
export const store={
 list:()=>chats,currentId:()=>active,current:()=>chats.find(c=>c.id===active),activate:id=>active=id,
 setOnChange:fn=>onChange=fn,
 importCloud(rows){const ids=new Set(chats.map(c=>c.id));for(const r of rows||[])if(!ids.has(r.id))chats.push({id:r.id,title:r.title,messages:r.messages||[],created:Date.parse(r.updated_at)||Date.now()});chats.sort((a,b)=>(b.created||0)-(a.created||0));if(!active)active=chats[0]?.id||null;save();},
 create(){const c={id:crypto.randomUUID(),title:'New chat',messages:[],created:Date.now()};chats.unshift(c);active=c.id;save();return c;},
 add(m){const c=this.current()||this.create();c.messages.push(m);if(c.messages.length===1)c.title=String(m.content||'New chat').slice(0,42);save();},
 remove(id){chats=chats.filter(c=>c.id!==id);if(active===id)active=chats[0]?.id||null;save();},
 clear(){chats=[];active=null;save();}
};