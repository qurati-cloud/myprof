import test from 'node:test';import assert from 'node:assert/strict';import {applyRoom,roomKey} from './room.mjs';
const host={id:'h',product:'myprof',canHost:true},student={id:'s',product:'myprof',canHost:false},other={id:'o',product:'myprof'},wamdah={id:'h',product:'wamdah',canHost:true};
const now=1000;const create=()=>applyRoom(null,host,'create',{},now).state;
const run=(s,a,op,d={})=>applyRoom(s,a,op,d,now);
function admitted(){let s=create();s=run(s,student,'join').state;s=run(s,host,'admit').state;s=run(s,host,'connect',{client:'h'.repeat(16)}).state;return run(s,student,'connect',{client:'s'.repeat(16)}).state}
const stroke={id:'stroke-1',color:'#123456',width:4,points:[[1,2],[3,4]]};
test('host creation and tenant separation',()=>{assert.equal(run(null,student,'create').status,403);assert.equal(run(create(),wamdah,'poll').status,404);assert.notEqual(roomKey('myprof','a'.repeat(43)),roomKey('wamdah','a'.repeat(43)));assert.throws(()=>roomKey('other','a'.repeat(43)))});
test('waiting room hides content and only host admits',()=>{let s=create();s=run(s,student,'join').state;assert.deepEqual(run(s,student,'poll').body,{status:'waiting'});assert.equal(run(s,student,'admit').status,403);assert.equal(run(s,other,'poll').status,403);s=run(s,host,'admit').state;assert.equal(run(s,student,'poll').body.status,'admitted');assert.equal(run(s,other,'join').status,403)});
test('board permissions, idempotence, late join and revision',()=>{let s=create();s=run(s,host,'board',{op:'add',stroke}).state;s=run(s,student,'join').state;s=run(s,host,'admit').state;assert.equal(run(s,student,'poll').body.board.length,1);assert.equal(run(s,student,'board',{op:'clear'}).status,403);assert.equal(run(s,student,'board',{op:'add',stroke}).status,403);s=run(s,host,'permission',{enabled:true}).state;s=run(s,student,'board',{op:'add',stroke:{...stroke,id:'s2'}}).state;assert.equal(run(s,student,'board',{op:'add',stroke:{...stroke,id:'s2'}}).changed,false);assert.equal(run(s,student,'board',{op:'clear'}).status,403);s=run(s,student,'board',{op:'undo'}).state;assert.equal(s.board.length,1);assert.equal(run(s,student,'poll',{revision:s.revision}).body.board,undefined);assert.equal(run(s,host,'board',{op:'add',stroke:{...stroke,points:[[NaN,1]]}}).status,400)});
test('signals delivered only to admitted intended peer',()=>{let s=admitted();s=run(s,host,'signal',{kind:'offer',generation:s.generation,client:'h'.repeat(16),payload:{type:'offer',sdp:'example'}}).state;assert.equal(run(s,host,'poll').body.signals.length,0);assert.equal(run(s,student,'poll').body.signals.length,1);assert.equal(run(s,student,'poll',{cursor:1}).body.signals.length,0);assert.equal(run(s,other,'signal',{kind:'ice',payload:{candidate:'x'}}).status,403)});
test('lock, rejection, expiry and end',()=>{let s=create();s=run(s,host,'lock',{enabled:true}).state;assert.equal(run(s,student,'join').status,403);s=run(s,host,'lock',{enabled:false}).state;s=run(s,student,'join').state;s=run(s,host,'reject').state;assert.equal(run(s,student,'join').status,403);s=run(s,host,'end').state;assert.equal(run(s,host,'poll').body.status,'ended');assert.equal(applyRoom(create(),host,'poll',{},now+86400001).status,404)});

test('reload invalidates old signaling without losing board',()=>{let s=admitted();s=run(s,host,'board',{op:'add',stroke}).state;const old=s.generation;s=run(s,student,'connect',{client:'n'.repeat(16)}).state;assert.equal(s.generation,old+1);assert.equal(s.board.length,1);assert.equal(run(s,host,'signal',{kind:'offer',generation:old,client:'h'.repeat(16),payload:{type:'offer',sdp:'old'}}).body.error,'stale_connection');assert.equal(run(s,student,'connect',{client:'n'.repeat(16)}).changed,false);assert.equal(run(s,host,'poll').body.connectedClients,true)});

test('bounded reconnect from either admitted participant and stale tab fencing',()=>{let s=admitted();const old=s.generation;const client='s'.repeat(16);assert.equal(run(s,student,'restart',{client,generation:old}).status,429);assert.equal(applyRoom(s,student,'restart',{client:'x'.repeat(16),generation:old},now+16000).status,409);s=applyRoom(s,student,'restart',{client,generation:old},now+16000).state;assert.equal(s.generation,old+1);assert.equal(applyRoom(s,student,'restart',{client,generation:s.generation},now+17000).status,429);assert.equal(run(s,student,'signal',{kind:'offer',generation:s.generation,client,payload:{type:'offer',sdp:'invalid role'}}).status,403);assert.equal(run(s,student,'poll',{client}).body.activeClient,true);assert.equal(run(s,student,'poll',{client:'x'.repeat(16)}).body.activeClient,false)});

test('shared image background is host-only, survives reload and is separate from ink',()=>{let s=admitted();const image='data:image/jpeg;base64,/9j/AAAA';assert.equal(run(s,student,'board',{op:'background',image}).status,403);assert.equal(run(s,host,'board',{op:'background',image:'data:image/svg+xml;base64,AAAA'}).status,400);s=run(s,host,'board',{op:'background',image}).state;assert.equal(run(s,student,'poll').body.background,image);s=run(s,host,'board',{op:'add',stroke}).state;s=run(s,host,'board',{op:'clear'}).state;assert.equal(s.background,image);assert.equal(s.board.length,0);s=run(s,host,'board',{op:'background',image:null}).state;assert.equal(run(s,student,'poll').body.background,null)});

test('host controls multipage board; each page preserves independent ink and image',()=>{let s=admitted();s=run(s,host,'board',{op:'add',stroke}).state;assert.equal(run(s,student,'page',{op:'new'}).status,403);s=run(s,host,'page',{op:'new'}).state;assert.equal(s.page,1);assert.equal(s.board.length,0);assert.equal(run(s,host,'board',{op:'add',stroke,page:0}).body.error,'stale_page');s=run(s,host,'board',{op:'add',stroke:{...stroke,id:'page2'},page:1}).state;assert.equal(run(s,student,'poll').body.pageCount,2);s=run(s,host,'page',{op:'select',page:0}).state;assert.equal(s.board[0].id,stroke.id);const a=run(s,host,'archive').body;assert.equal(a.pages.length,2);assert.equal(a.pages[1].board[0].id,'page2');assert.equal(a.pages[0].board[0].owner,undefined);assert.equal(run(s,student,'archive').status,403);for(let i=2;i<8;i++)s=run(s,host,'page',{op:'new'}).state;assert.equal(run(s,host,'page',{op:'new'}).body.error,'page_limit')});

test('Arabic text annotations preserve direction and obey board permissions',()=>{let s=admitted();const text={type:'text',id:'text-1',text:'بِسْمِ الله',direction:'rtl',size:40,x:700,y:50,color:'#123456'};assert.equal(run(s,student,'board',{op:'add',stroke:text}).status,403);assert.equal(run(s,host,'board',{op:'add',stroke:{...text,size:999}}).status,400);s=run(s,host,'board',{op:'add',stroke:text}).state;assert.equal(run(s,student,'poll').body.board[0].text,text.text);assert.equal(run(s,host,'archive').body.pages[0].board[0].direction,'rtl');s=run(s,host,'board',{op:'undo'}).state;assert.equal(s.board.length,0)});

test('chat is limited to admitted members, survives polling, is idempotent and bounded',()=>{let s=create();s=run(s,student,'join').state;assert.equal(run(s,student,'chat',{id:'m',text:'hello'}).status,403);s=run(s,host,'admit').state;s=run(s,student,'chat',{id:'m',text:' مرحبًا '}).state;assert.equal(run(s,host,'poll').body.chat[0].text,'مرحبًا');assert.equal(run(s,host,'poll',{chatCursor:1}).body.chat.length,0);assert.equal(run(s,student,'chat',{id:'m',text:'duplicate'}).changed,false);assert.equal(run(s,other,'poll').status,403);for(let i=0;i<4;i++)s=run(s,student,'chat',{id:'m'+i,text:'x'}).state;assert.equal(run(s,student,'chat',{id:'sixth',text:'x'}).status,429);assert.equal(run(s,host,'chat',{id:'long',text:'x'.repeat(1001)}).status,400)});
test('PDF import adds a new shared page without erasing existing board',()=>{let s=admitted(),image='data:image/jpeg;base64,/9j/AAAA';s=run(s,host,'board',{op:'add',stroke}).state;assert.equal(run(s,student,'page',{op:'import',image}).status,403);assert.equal(run(s,host,'page',{op:'import',image:'data:text/html;base64,AAAA'}).status,400);s=run(s,host,'page',{op:'import',image}).state;assert.equal(s.page,1);assert.equal(s.background,image);assert.equal(s.board.length,0);assert.equal(run(s,student,'poll').body.background,image);s=run(s,host,'page',{op:'select',page:0}).state;assert.equal(s.board[0].id,stroke.id)});

test('shared board starts closed; only host can present or close; group participants follow',()=>{
 for(const mode of ['individual','group']){
  const h={id:'h',product:'wamdah',canHost:true},g={id:'s',product:'wamdah',canHost:true};let s=run(null,h,'create',{mode}).state;
  s=run(s,g,'join').state;s=run(s,h,'admit',mode==='group'?{target:g.id}:{}).state;
  assert.equal(run(s,h,'poll').body.boardVisible,false);
  assert.equal(run(s,g,'board',{op:'visibility',visible:true}).status,403);
  s=run(s,h,'board',{op:'visibility',visible:true}).state;
  assert.equal(run(s,g,'poll').body.boardVisible,true);
  s=run(s,h,'board',{op:'add',stroke}).state;
  s=run(s,h,'board',{op:'visibility',visible:false}).state;
  assert.equal(run(s,g,'poll').body.boardVisible,false);assert.equal(s.board.length,1);
 }
});
test('move preserves the existing element, rejects unauthorized or out of bounds changes',()=>{
 let s=admitted();const t={type:'text',id:'t',text:'أحكام النون',direction:'rtl',size:32,x:500,y:100,color:'#123456'};
 s=run(s,host,'board',{op:'add',stroke}).state;s=run(s,host,'board',{op:'add',stroke:t}).state;
 assert.equal(run(s,student,'board',{op:'move',id:'t',dx:10,dy:10}).status,403);
 s=run(s,host,'permission',{enabled:true}).state;
 assert.equal(run(s,student,'board',{op:'move',id:'t',dx:10,dy:10}).status,403);
 assert.equal(run(s,host,'board',{op:'move',id:'t',dx:1200,dy:0}).status,400);
 assert.equal(run(s,host,'board',{op:'move',id:'t',dx:1.5,dy:0}).status,400);
 s=run(s,host,'board',{op:'move',id:'t',dx:40,dy:30}).state;
 assert.equal(s.board[1].x,540);assert.equal(s.board[1].y,130);assert.equal(s.board[1].text,t.text);
 s=run(s,host,'board',{op:'move',id:stroke.id,dx:20,dy:10}).state;
 assert.deepEqual(s.board[0].points,[[21,12],[23,14]]);assert.equal(s.board.length,2);
 assert.deepEqual(run(s,student,'poll').body.board[0].points,[[21,12],[23,14]]);
});

test('multiline text boxes persist and can be edited by their owner or host',()=>{
 let s=admitted();const item={type:'text',id:'multi',text:'First\nSecond',direction:'rtl',size:32,x:500,y:100,boxWidth:400,color:'#123456'};
 s=run(s,host,'board',{op:'add',stroke:item}).state;
 assert.equal(s.board[0].text,item.text);assert.equal(s.board[0].boxWidth,400);
 assert.equal(run(s,student,'board',{op:'editText',stroke:{...item,text:'Other'}}).status,403);
 s=run(s,host,'permission',{enabled:true}).state;
 assert.equal(run(s,student,'board',{op:'editText',stroke:{...item,text:'Other'}}).status,403);
 assert.equal(run(s,host,'board',{op:'editText',stroke:{...item,boxWidth:1201}}).status,400);
 s=run(s,host,'board',{op:'editText',stroke:{...item,text:'New\nLine'}}).state;
 assert.equal(s.board.length,1);assert.equal(run(s,student,'poll').body.board[0].text,'New\nLine');
 assert.equal(run(s,host,'archive').body.pages[0].board[0].boxWidth,400);
});

test('paragraph alignment is persisted in shared text and archives and invalid alignments rejected',()=>{
 let s=admitted();const item={type:'text',id:'align-test',text:'عنوان\nالنص\nThird',direction:'rtl',size:32,x:600,y:100,boxWidth:400,color:'#123456',alignments:['center','right','left']};
 assert.equal(run(s,host,'board',{op:'add',stroke:{...item,alignments:['left']}}).status,400);
 assert.equal(run(s,host,'board',{op:'add',stroke:{...item,alignments:['center','bad','left']}}).status,400);
 s=run(s,host,'board',{op:'add',stroke:item}).state;
 assert.deepEqual(run(s,student,'poll').body.board[0].alignments,item.alignments);
 s=run(s,host,'board',{op:'editText',stroke:{...item,alignments:['center','justify','left']}}).state;
 assert.deepEqual(run(s,host,'archive').body.pages[0].board[0].alignments,['center','justify','left']);
});

test('selective erase, redo and formatting are authorized and preserved in both room modes',()=>{
 for(const mode of ['individual','group']){
 const h={id:'h',product:'wamdah',canHost:true},g={id:'s',product:'wamdah'};let s=run(null,h,'create',{mode}).state;s=run(s,g,'join').state;s=run(s,h,'admit',mode==='group'?{target:g.id}:{}).state;
 const text={type:'text',id:'styled',text:'نص',direction:'rtl',size:32,x:500,y:100,color:'#123456',font:'traditional',bold:true,italic:true,underline:true};
 assert.equal(run(s,h,'board',{op:'add',stroke:{...text,font:'bad'}}).status,400);
 s=run(s,h,'board',{op:'add',stroke:text}).state;s=run(s,h,'board',{op:'add',stroke}).state;
 s=run(s,h,'permission',{target:g.id,enabled:true}).state;assert.equal(run(s,g,'board',{op:'erase',id:text.id}).status,403);
 s=run(s,h,'board',{op:'erase',id:text.id}).state;assert.equal(s.board.length,1);
 assert.equal(run(s,g,'board',{op:'redo'}).changed,false);
 s=run(s,h,'board',{op:'redo'}).state;assert.equal(s.board[0].font,'traditional');assert.equal(s.board[0].bold,true);assert.equal(run(s,h,'archive').body.pages[0].board[0].underline,true);
 s=run(s,h,'board',{op:'undo'}).state;s=run(s,h,'board',{op:'redo'}).state;assert.equal(s.board.length,2);
 s=run(s,h,'board',{op:'undo'}).state;s=run(s,h,'page',{op:'new'}).state;assert.equal(run(s,h,'board',{op:'redo',page:1}).changed,false);
 }
});

test('reopen a saved lesson atomically, validate limits and ignore imported ownership',()=>{
 for(const mode of ['individual','group']){
 const h={id:'h',product:'wamdah',canHost:true},g={id:'s',product:'wamdah',canHost:true};let s=run(null,h,'create',{mode}).state;s=run(s,g,'join').state;s=run(s,h,'admit',mode==='group'?{target:g.id}:{}).state;
 s=run(s,h,'board',{op:'add',stroke}).state;const archive=run(s,h,'archive').body;
 const styled={type:'text',id:'restored',text:'دَرْسٌ',direction:'rtl',size:32,x:500,y:100,color:'#123456',font:'traditional',bold:true,owner:'untrusted'};
 archive.pages.push({background:null,board:[styled]});
 assert.equal(run(s,g,'restore',{archive,revision:s.revision}).status,403);
 assert.equal(run(s,h,'restore',{archive,revision:s.revision-1}).body.error,'stale_board');
 for(const bad of [{...archive,pages:[]},{...archive,pages:Array(9).fill(archive.pages[0])},{...archive,pages:[{background:'data:text/html,evil',board:[]}]},{...archive,pages:[{background:null,board:[styled,styled]}]},{...archive,pages:[{background:null,board:[{...styled,font:'unknown'}]}]}])assert.equal(run(s,h,'restore',{archive:bad,revision:s.revision}).status,400);
 const old=s.revision;s=run(s,h,'restore',{archive,revision:old}).state;assert.equal(s.revision,old+1);assert.equal(s.page,0);assert.equal(s.pages.length,1);assert.equal(s.pages[0].board[0].owner,h.id);
 assert.equal(run(s,g,'poll').body.pageCount,2);s=run(s,h,'page',{op:'select',page:1}).state;assert.equal(run(s,g,'poll').body.board[0].text,'دَرْسٌ');assert.equal(run(s,h,'archive').body.pages[1].board[0].owner,undefined);
 }
});
test('group move is atomic, authorized per element and bounded; layer order keeps relative order',()=>{
 let s=admitted();const t={type:'text',id:'t',text:'تجويد',direction:'rtl',size:32,x:500,y:100,color:'#123456'};
 s=run(s,host,'board',{op:'add',stroke}).state;s=run(s,host,'board',{op:'add',stroke:t}).state;
 s=run(s,host,'permission',{enabled:true}).state;s=run(s,student,'board',{op:'add',stroke:{...stroke,id:'mine',points:[[100,100],[120,120]]}}).state;
 assert.equal(run(s,student,'board',{op:'moveMany',ids:['mine','t'],dx:5,dy:5}).status,403);
 assert.equal(run(s,host,'board',{op:'moveMany',ids:['t','t'],dx:5,dy:5}).status,400);
 assert.equal(run(s,host,'board',{op:'moveMany',ids:['t','missing'],dx:5,dy:5}).status,404);
 assert.equal(run(s,host,'board',{op:'moveMany',ids:['stroke-1','t'],dx:-10,dy:0}).status,400,'one element leaving the board rejects the whole move');
 assert.equal(run(s,host,'board',{op:'moveMany',ids:Array.from({length:61},(_,i)=>'x'+i),dx:1,dy:1}).status,400);
 const before=s.revision;let r=run(s,host,'board',{op:'moveMany',ids:['stroke-1','t'],dx:20,dy:10});assert.equal(r.status,200);s=r.state;
 assert.equal(s.revision,before+1);assert.deepEqual(s.board[0].points,[[21,12],[23,14]]);assert.equal(s.board[1].x,520);assert.equal(s.board[2].points[0][0],100);
 s=run(s,student,'board',{op:'moveMany',ids:['mine'],dx:10,dy:0}).state;assert.equal(s.board[2].points[0][0],110);
 assert.equal(run(s,student,'board',{op:'order',ids:['t'],to:'front'}).status,403);
 assert.equal(run(s,host,'board',{op:'order',ids:['t'],to:'middle'}).status,400);
 s=run(s,host,'board',{op:'order',ids:['stroke-1','t'],to:'front'}).state;assert.deepEqual(s.board.map(x=>x.id),['mine','stroke-1','t']);
 assert.equal(run(s,host,'board',{op:'order',ids:['stroke-1','t'],to:'front'}).changed,false);
 s=run(s,student,'board',{op:'order',ids:['mine'],to:'front'}).state;assert.deepEqual(s.board.map(x=>x.id),['stroke-1','t','mine']);
 s=run(s,host,'board',{op:'order',ids:['mine'],to:'back'}).state;assert.deepEqual(s.board.map(x=>x.id),['mine','stroke-1','t']);
 assert.equal(run(s,student,'poll').body.board.length,3);
});
test('participants clear only their own drawings; host clears everything',()=>{
 let s=admitted();s=run(s,host,'board',{op:'add',stroke}).state;
 assert.equal(run(s,student,'board',{op:'clearMine'}).status,403,'read-only participant cannot clear');
 s=run(s,host,'permission',{enabled:true}).state;
 s=run(s,student,'board',{op:'add',stroke:{...stroke,id:'s-a'}}).state;s=run(s,student,'board',{op:'add',stroke:{...stroke,id:'s-b'}}).state;
 assert.equal(run(s,student,'board',{op:'clear'}).status,403);
 let r=run(s,student,'board',{op:'clearMine'});assert.equal(r.status,200);s=r.state;assert.deepEqual(s.board.map(x=>x.id),['stroke-1']);
 assert.equal(run(s,student,'board',{op:'clearMine'}).changed,false);
 assert.equal(run(s,student,'board',{op:'redo'}).changed,false,'cleared items cannot be redone into the board');
 s=run(s,host,'board',{op:'clear'}).state;assert.equal(s.board.length,0);
});
