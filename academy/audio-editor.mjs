const outputRate = 16000;

function monoSamples(buffer) {
  const channels = Array.from({length:buffer.numberOfChannels},(_,index)=>buffer.getChannelData(index));
  const length = Math.ceil(buffer.length * outputRate / buffer.sampleRate);
  const result = new Float32Array(length);
  for (let i=0;i<length;i++) {
    const source = i * buffer.sampleRate / outputRate;
    const left = Math.floor(source), fraction = source-left;
    for (const channel of channels) {
      const a = channel[Math.min(left,channel.length-1)] || 0;
      const b = channel[Math.min(left+1,channel.length-1)] || 0;
      result[i] += (a+(b-a)*fraction) / channels.length;
    }
  }
  return result;
}

function noiseGate(samples, strength) {
  if (strength <= 0 || samples.length < outputRate/4) return;
  const window = Math.max(160,Math.floor(outputRate*.02));
  const levels=[];
  for(let start=0;start<samples.length;start+=window){
    let sum=0;for(let i=start;i<Math.min(start+window,samples.length);i++)sum+=samples[i]*samples[i];
    levels.push(Math.sqrt(sum/Math.max(1,Math.min(window,samples.length-start))));
  }
  levels.sort((a,b)=>a-b);
  const floor=levels[Math.floor((levels.length-1)*.2)]||0;
  const threshold=floor*(1+strength*1.8);
  const knee=Math.max(.003,threshold*.5);
  for(let i=0;i<samples.length;i++){
    const level=Math.abs(samples[i]);
    const reduction=level<=threshold?1-strength*.9:level<threshold+knee?(1-strength*.9)*(threshold+knee-level)/knee:0;
    samples[i]*=1-reduction;
  }
}

function addReverb(samples, amount) {
  if (amount <= 0) return;
  const dry=new Float32Array(samples);
  const delays=[Math.round(outputRate*.031),Math.round(outputRate*.047),Math.round(outputRate*.071)];
  const feedback=.15 + amount*.0065, wet=amount*.42;
  for(let i=0;i<samples.length;i++){
    let echo=0;
    for(const delay of delays) if(i>=delay) echo+=samples[i-delay]*feedback;
    samples[i]=dry[i]*(1-wet*.55)+echo*wet;
  }
}

export function encodeWav(samples, sampleRate=outputRate) {
  const bytes=new ArrayBuffer(44+samples.length*2),view=new DataView(bytes);
  const write=(offset,value)=>{for(let i=0;i<value.length;i++)view.setUint8(offset+i,value.charCodeAt(i))};
  write(0,'RIFF');view.setUint32(4,bytes.byteLength-8,true);write(8,'WAVE');write(12,'fmt ');
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
  view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*2,true);
  view.setUint16(32,2,true);view.setUint16(34,16,true);write(36,'data');view.setUint32(40,samples.length*2,true);
  for(let i=0;i<samples.length;i++){
    const value=Math.max(-1,Math.min(1,samples[i]));
    view.setInt16(44+i*2,value<0?value*32768:value*32767,true);
  }
  return new Blob([bytes],{type:'audio/wav'});
}

export function processAudioBuffer(buffer, settings={}) {
  const samples=monoSamples(buffer);
  const start=Math.max(0,Math.min(99,Number(settings.startPct)||0))/100;
  const end=Math.max(start+.01,Math.min(100,Number(settings.endPct)||100))/100;
  const selectedStart=Math.floor(samples.length*start),selectedEnd=Math.max(selectedStart+1,Math.floor(samples.length*end));
  const selection=samples.subarray(selectedStart,selectedEnd);
  noiseGate(selection,Math.max(0,Math.min(1,(Number(settings.noiseReduction)||0)/100)));
  addReverb(selection,Math.max(0,Math.min(1,(Number(settings.reverb)||0)/100)));
  const gain=Math.max(.01,Math.min(2,(Number(settings.gain)||100)/100));
  const fadeInEnd=Math.max(1,Math.min(100,Number(settings.fadeInEndPct)||1))/100;
  const fadeOutStart=Math.max(1,Math.min(100,Number(settings.fadeOutStartPct)||100))/100;
  for(let i=0;i<selection.length;i++){
    const position=i/Math.max(1,selection.length-1);
    let envelope=1;
    if(fadeInEnd>0&&position<fadeInEnd)envelope=Math.min(envelope,position/fadeInEnd);
    if(fadeOutStart<1&&position>fadeOutStart)envelope=Math.min(envelope,(1-position)/(1-fadeOutStart));
    selection[i]*=gain*Math.max(0,envelope);
  }
  const normalize=Boolean(settings.normalize), target=Math.max(.01,Math.min(1,(Number(settings.normalizeTarget)||100)/100));
  if(normalize){
    const range=settings.normalizeScope==='all'?samples:selection;
    let peak=0;for(const value of range)peak=Math.max(peak,Math.abs(value));
    if(peak>0){const multiplier=target/peak;for(let i=0;i<range.length;i++)range[i]*=multiplier;}
  }
  const result=settings.trimSelection?new Float32Array(selection):samples;
  for(let i=0;i<result.length;i++)result[i]=Math.max(-1,Math.min(1,result[i]));
  return {blob:encodeWav(result),samples:result,duration:result.length/outputRate,sampleRate:outputRate};
}
