// Bounded room attachments. Bytes are never included in routine polling.
const MAX_FILES=4,MAX_SIZE=512*1024,CHUNK=48000;
const idOK=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{16,64}$/.test(s);
const fail=(status,error)=>({status,body:{error}});
const types={'pdf':'application/pdf','png':'image/png','jpg':'image/jpeg','jpeg':'image/jpeg','txt':'text/plain','docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document','xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','pptx':'application/vnd.openxmlformats-officedocument.presentationml.presentation'};
export function roomFiles(s,actor,data,now){
 s.files??=[];const result=(body={},changed=false)=>({status:200,body,changed,state:s});
 const file=s.files.find(f=>f.id===data.id),host=s.host===actor.id;
 if(data.op==='list')return result({files:s.files.filter(f=>f.complete||f.owner===actor.id).map(({chunks,owner,...meta})=>({...meta,mine:owner===actor.id,canRemove:host||owner===actor.id}))});
 if(!idOK(data.id))return fail(400,'invalid_file');
 if(data.op==='begin'){
  if(file)return file.owner===actor.id&&!file.complete?result({next:file.chunks.length}):fail(409,'file_exists');
  const name=typeof data.name==='string'?data.name.trim():'',ext=name.split('.').at(-1)?.toLowerCase();
  if(!name||name.length>120||/[\\/\x00-\x1f\x7f]/.test(name)||!Object.hasOwn(types,ext)||!Number.isSafeInteger(data.size)||data.size<1||data.size>MAX_SIZE)return fail(400,'invalid_file');
  if(s.files.length>=MAX_FILES)return fail(409,'file_limit');
  s.files.push({id:data.id,name,size:data.size,type:types[ext],owner:actor.id,at:now,complete:false,chunks:[]});return result({next:0},true);
 }
 if(!file)return fail(404,'file_unavailable');
 if(data.op==='remove'){if(!host&&file.owner!==actor.id)return fail(403,'forbidden');s.files=s.files.filter(f=>f!==file);return result({},true)}
 if(data.op==='read'){
  if(!file.complete||!Number.isInteger(data.part)||data.part<0||data.part>=file.chunks.length)return fail(404,'file_unavailable');
  return result({chunk:file.chunks[data.part],parts:file.chunks.length});
 }
 if(file.owner!==actor.id||file.complete)return fail(403,'forbidden');
 if(data.op==='chunk'){
  const {part,chunk}=data,total=Math.ceil(file.size/3)*4,expected=Math.min(CHUNK,total-part*CHUNK);
  if(!Number.isInteger(part)||part<0||part!==file.chunks.length||expected<=0||typeof chunk!=='string'||chunk.length!==expected||!/^[A-Za-z0-9+/]+={0,2}$/.test(chunk)||part*CHUNK+chunk.length<total&&chunk.includes('='))return fail(400,'invalid_chunk');
  file.chunks.push(chunk);return result({next:file.chunks.length},true);
 }
 if(data.op==='finish'){
  const total=file.chunks.reduce((n,c)=>n+c.length,0);if(total!==Math.ceil(file.size/3)*4)return fail(409,'incomplete_file');
  const tail=file.chunks.at(-1),padding=(3-file.size%3)%3;if((tail.match(/=+$/)?.[0].length||0)!==padding)return fail(400,'invalid_chunk');
  file.complete=true;return result({},true);
 }
 return fail(400,'invalid_operation');
}
