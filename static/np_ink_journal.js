/* A journal belongs to one reader. Pages keep independent undo stacks and
   serial writes. A delayed response can never paint a different slide. */
(function(){
  'use strict';
  window.NpInkJournal = function({api, owner, localKey, changed, status, busy, laser}) {
    const pages = new Map();
    let current=null, session=null;
    function notify(p){
      if(current!==p)return;
      const msg=p.error|| (p.sending||p.pending ? 'Saving' : p.session ? 'Live' : localKey ? 'This tab' : 'Local');
      status(p.error?'is-error':p.sending||p.pending?'is-pending':'is-synced',msg);
    }
    function display(p){
      if(p!==current)return;
      changed(p.list.slice(),p.stamp);
      notify(p);
    }
    function select(id,n){
      if(session!==id){
        session=id;
        pages.forEach((row,key)=>{
          if(row.session && row.session!==id){
            clearTimeout(row.timer);
            pages.delete(key);
          }
        });
      }
      const key=(id||'local')+':'+n;
      if(current?.key===key)return;
      if(current?.pending && current.session===session)send(current);
      let p=pages.get(key);
      if(!p){
        p={key,n,session:id,list:[],back:[],forward:[],revision:0,stamp:null,loaded:!id,delay:400};
        if(!id&&owner&&localKey){
          try{
            const notes=JSON.parse(sessionStorage.getItem(localKey+n));
            if(Array.isArray(notes))p.list=notes;
          }catch{}
        }
        pages.set(key,p);
      }
      current=p;
      display(p);
    }
    function queue(p,wait){
      clearTimeout(p.timer);
      p.timer=setTimeout(()=>p.loaded?send(p):read(p,true),wait);
    }
    function save(p){
      p.revision++;
      if(!p.session){
        if(localKey)try{
          if(p.list.length)sessionStorage.setItem(localKey+p.n,JSON.stringify(p.list));
          else sessionStorage.removeItem(localKey+p.n);
          p.error='';
        }catch{p.error='In memory only';}
      }else{
        p.pending=true;
        queue(p,175);
      }
      notify(p);
    }
    function change(list){
      const p=current;
      if(!owner||!p)return;
      if(list.length===p.list.length&&list.every((s,i)=>s===p.list[i]))return;
      p.back.push(p.list);
      if(p.back.length>60)p.back.shift();
      p.forward=[];
      p.list=list.slice();
      save(p);
    }
    function undo(redo){
      const p=current;
      if(!owner||!p||busy())return;
      if(redo){
        if(!p.forward.length)return;
        p.back.push(p.list);
        p.list=p.forward.pop();
      }else{
        if(!p.back.length&&!p.list.length)return;
        p.forward.push(p.list);
        p.list=p.back.length?p.back.pop():p.list.slice(0,-1);
      }
      save(p);
      display(p);
    }
    function retry(p){
      p.error='Retrying';
      notify(p);
      if(p.pending && session===p.session){
        queue(p,p.delay);
        p.delay=Math.min(12000,p.delay*2);
      }
    }
    async function send(p,keepalive=false){
      if(!p.session||p.session!==session||p.sending||!p.pending||!owner)return;
      if(!p.loaded){read(p,true);return;}
      const version=p.revision;
      p.sending=true;
      try{
        const response=await fetch(api,{method:'POST',credentials:'same-origin',keepalive,
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({session_id:p.session,slide_index:p.n,strokes:p.list})});
        if(!response.ok)throw Error();
        const result=await response.json();
        if(!result.ok||result.session_id!==p.session||result.slide_index!==p.n)throw Error();
        p.error='';p.delay=400;
        p.stamp=result.updated_at;
        p.pending=version!==p.revision;
        if(p.pending)queue(p,15);
      }catch{retry(p);}
      finally{p.sending=false;notify(p);}
    }
    async function read(p,force){
      if(!p?.session||!api||p.session!==session||p.reading||p.sending||(p.loaded&&p.pending))return;
      p.reading=true;
      const version=p.revision;
      try{
        const response=await fetch(api+'?slide_index='+encodeURIComponent(p.n),{credentials:'same-origin',cache:'no-store'});
        if(!response.ok)throw Error();
        const data=await response.json();
        if(!data.ok||data.session_id!==p.session||data.slide_index!==p.n||session!==p.session)return;
        if(current===p&&data.laser)laser(data.laser);
        if(p===current && busy()){queueRead(p);return;}
        if(p.loaded&&(p.revision!==version||data.updated_at===p.stamp))return;
        const remote=Array.isArray(data.strokes)?data.strokes:[];
        if(!p.loaded&&p.pending){
          // First pen stroke beat the initial GET. Keep both the saved work
          // and the new strokes, including the base for the next undo.
          p.list=remote.concat(p.list);
          p.back=p.back.map(list=>remote.concat(list));
          p.forward=p.forward.map(list=>remote.concat(list));
        }else{
          p.list=remote;
          p.back=[];p.forward=[];
        }
        p.stamp=data.updated_at||null;
        p.error='';p.loaded=true;
        display(p);
        if(p.pending)queue(p,0);
      }catch{retry(p);}
      finally{p.reading=false;}
    }
    function queueRead(p){
      clearTimeout(p.later);
      p.later=setTimeout(()=>{if(!p.loaded||p===current)read(p,true);},120);
    }
    window.addEventListener('pagehide',()=>{pages.forEach(p=>send(p,true));});
    return {
      select,change,undo,
      canUndo:()=>!!(current?.back.length||current?.list.length),
      canRedo:()=>!!current?.forward.length,
      refresh(force,stamp){
        if(current&&(!current.loaded||force||current.stamp!==stamp))read(current,force);
      },
      notify:()=>{if(current)notify(current);}
    };
  };
})();
