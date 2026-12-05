import assert from 'node:assert/strict';
import test from 'node:test';
import { encodeWav, processAudioBuffer } from './audio-editor.mjs';

function buffer(samples, sampleRate=16000) {
  return {length:samples.length,numberOfChannels:1,sampleRate,getChannelData:()=>samples};
}

test('audio processing trims the selected range and exports mono PCM WAV',()=>{
  const input=Float32Array.from({length:16000},(_,i)=>i/16000*.4);
  const result=processAudioBuffer(buffer(input),{startPct:25,endPct:75,trimSelection:true,gain:100});
  assert.equal(result.duration,.5);
  assert.equal(result.samples.length,8000);
  assert.equal(result.blob.type,'audio/wav');
  return result.blob.arrayBuffer().then(bytes=>{
    const view=new DataView(bytes);
    assert.equal(String.fromCharCode(...new Uint8Array(bytes,0,4)),'RIFF');
    assert.equal(view.getUint32(24,true),16000);
    assert.equal(view.getUint16(22,true),1);
    assert.equal(view.getUint16(34,true),16);
    assert.equal(view.getUint32(40,true),16000);
  });
});

test('normalization can target the selected region without changing the rest',()=>{
  const input=Float32Array.from({length:16000},(_,i)=>i<8000?.1:.4);
  const result=processAudioBuffer(buffer(input),{startPct:0,endPct:50,trimSelection:false,normalize:true,normalizeScope:'selection',normalizeTarget:50,gain:100});
  assert.ok(Math.abs(result.samples[1000]-.5)<.01);
  assert.ok(Math.abs(result.samples[12000]-.4)<.01);
});

test('WAV exporter writes a valid RIFF payload of the expected size',async()=>{
  const output=encodeWav(new Float32Array([0,.5,-1]));
  const bytes=await output.arrayBuffer();
  assert.equal(bytes.byteLength,50);
  assert.equal(new DataView(bytes).getUint32(4,true),42);
});
