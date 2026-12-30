let ctx = null;
let master = null;
let noiseBuf = null;
let enabled = true;
let volume = 1;

export function ensureAudio(){
  try{
    if(!ctx){
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = .5 * volume; master.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 1.2);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for(let i=0;i<len;i++) d[i] = Math.random()*2-1;
    }
    if(ctx.state === 'suspended') ctx.resume().catch(()=>{});
  }catch(e){ ctx = null; }
}
export function setAudioEnabled(v){ enabled = v; }
export function setMasterVolume(v){
  volume = Math.max(0, Math.min(1, Number(v) || 0));
  if(master) master.gain.value = .5 * volume;
}

function noise(dur, freq, q, gain, type='lowpass', freqEnd){
  if(!ctx || !master || !enabled) return;
  try{
    const t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if(freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.max(.0001, gain), t);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t); src.stop(t + dur + .03);
  }catch(e){}
}
function tone(freq, freqEnd, dur, gain, type='sine', delay=0){
  if(!ctx || !master || !enabled) return;
  try{
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(Math.max(20, freq), t);
    if(freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(.0001, gain), t + .008);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + .03);
  }catch(e){}
}

export const sfx = {
  shot(){
    noise(.24, 1700, .8, .85, 'lowpass', 240);
    noise(.07, 3400, .9, .5, 'highpass', 1200);
    tone(150, 42, .22, .75, 'triangle');
    tone(920, 240, .035, .22, 'square');
  },
  hit(head){
    if(head){ tone(1560, 1180, .09, .26, 'square'); tone(2340, 1900, .06, .12, 'sine'); }
    else tone(880, 620, .07, .22, 'square');
    noise(.045, 2400, 1.2, .26, 'bandpass', 1400);
  },
  kill(){
    tone(230, 68, .28, .32, 'sawtooth');
    noise(.24, 420, .8, .32, 'lowpass', 120);
  },
  dry(){ tone(660, 420, .045, .2, 'square'); noise(.03, 1800, 1, .12, 'bandpass'); },
  reloadStart(){
    noise(.05, 2400, 2, .24, 'bandpass', 1200);
    tone(540, 320, .05, .14, 'square', .02);
    noise(.06, 1500, 2, .2, 'bandpass', 800);
  },
  reloadEnd(){
    noise(.05, 1900, 2, .22, 'bandpass', 900);
    tone(420, 620, .06, .16, 'square');
  },
  hurt(){
    tone(130, 62, .3, .42, 'sawtooth');
    noise(.22, 320, .7, .3, 'lowpass', 110);
  },
  wave(){
    tone(185, 92, .65, .3, 'sawtooth');
    tone(92, 60, .9, .28, 'triangle');
    noise(.14, 220, 1.2, .2, 'bandpass', 90);
  },
  ally(){
    noise(.1, 1200, .8, .16, 'lowpass', 320);
    tone(110, 60, .1, .16, 'triangle');
  },
  buy(){
    tone(660, 990, .12, .16, 'square');
    tone(990, 1320, .16, .14, 'square', .08);
  },
  groan(){
    tone(95 + Math.random()*35, 52, .5, .11, 'sawtooth');
    noise(.32, 260, 1.4, .1, 'bandpass', 120);
  }
};
