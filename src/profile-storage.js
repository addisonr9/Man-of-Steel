// Version 1 is additive and retains compatibility with v4.4.0.
function versionProfileEnvelope(p){if(!p||!Array.isArray(p.items)||(p.schemaVersion!==undefined&&p.schemaVersion!==1))throw Error('Unsupported profile envelope');return {...p,schemaVersion:1};}
function createProfileStorage(getStorage,profileKey,legacyKey){
 let locked=false;
 return {
  load(defaultProfiles,createLegacyProfile){
   try{
    const store=getStorage(),raw=store.getItem(profileKey);
    if(raw!==null){
     const p=JSON.parse(raw);
     if(!p||!Array.isArray(p.items)||!(p.items.length===0||p.items.some(x=>x&&x.id===p.active))||!p.items.every(x=>x&&typeof x.id==='string'&&Array.isArray(x.routine)&&x.data&&Array.isArray(x.data.history)&&x.data.drafts&&typeof x.data.drafts==='object'))throw Error('Invalid profile data');
     if(p.schemaVersion!==undefined&&p.schemaVersion!==1)throw Error('Unsupported profile version');
     return {profiles:p,ok:true};
    }
    const legacy=store.getItem(legacyKey);
    if(legacy!==null){
     const x=JSON.parse(legacy);
     if(!x||!Array.isArray(x.history)||!x.drafts||typeof x.drafts!=='object')throw Error('Invalid legacy data');
     if(typeof createLegacyProfile==='function'){const p=createLegacyProfile(x);return {profiles:{active:p.id,items:[p]},ok:true};}
     if(!defaultProfiles.items[0])throw Error('Legacy profile factory required');
     defaultProfiles.items[0].data=x;
    }
    return {profiles:defaultProfiles,ok:true};
   }catch(e){locked=true;return {profiles:defaultProfiles,ok:false};}
  },
  write(profiles){
   if(locked)throw Error('Existing storage could not be read; writes are blocked to protect it.');
   const store=getStorage(),raw=store.getItem(profileKey);
   if(raw!==null){const previous=JSON.parse(raw);if(previous.schemaVersion!==undefined&&previous.schemaVersion!==1)throw Error('Unsupported stored version');}
   store.setItem(profileKey,JSON.stringify(versionProfileEnvelope(profiles)));
  }
 };
}
