// One CPU-based PyTorch worker per reading window; lesson navigation leaves it warm.
import {mountRuntimeRecovery} from './runtime-recovery.mjs';
import {saveReadingState} from './experiment-state.mjs';
const key='pytorch-lab:runner-idle',introKey='pytorch-lab:runner-intro:1',choices=[5,15,30,60];
let minutes=30;try{const saved=Number(localStorage.getItem(key));if(choices.includes(saved))minutes=saved;}catch{}
let acknowledged=false;try{acknowledged=localStorage.getItem(introKey)==='1';}catch{}
let worker,pending,lastUsed=0,expiry,phase='Stopped',generation=0,origin,wasmBytes=0,lastRunMs=null,settingSaved=true;
const button=document.querySelector('#code-runner-open'),summary=document.querySelector('#runner-summary');
const dialog=document.createElement('section');dialog.id='code-runner-dialog';dialog.className='code-runner-panel';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-labelledby','runner-title');dialog.setAttribute('popover','auto');
const nativePopover='showPopover' in dialog;if(!nativePopover)dialog.hidden=true;
dialog.innerHTML=`<div class="runner-heading"><h2 id="runner-title">Code runner</h2><button type="button" data-close>Close</button></div>
<p data-state role="status">Click Run code in a lesson to start the code runner.</p>
<dl class="runner-measures"><div><dt><abbr title="WebAssembly">WASM</abbr> memory allocated</dt><dd data-memory>0.0 MiB</dd></div><div><dt>Last run</dt><dd data-time>No completed run</dd></div></dl>
<p class="runner-measure-note">PyTorch uses this device’s CPU. Memory is the last reported WASM allocation, excluding other browser memory. Time includes startup and Python execution.</p>
<label class="runner-timeout" for="runner-idle">Keep ready between runs <select id="runner-idle" aria-describedby="runner-idle-help">${choices.map(n=>`<option value="${n}">${n} minutes</option>`).join('')}</select></label>
<p class="runner-setting-note" id="runner-idle-help">Frees memory after this time without a run. Saved in this browser.</p>
<div class="runner-actions"><button type="button" data-start>Start code runner</button><button type="button" data-stop hidden>Free memory</button></div>
<p class="runner-setting-note">Stopping keeps your code, predictions, results and plots.</p>`;
document.body.append(dialog);
const opened=()=>nativePopover?dialog.matches(':popover-open'):!dialog.hidden;
let panelReturnFocus=button;
function fitPanel(){
 if(!opened())return;
 const anchor=button.getBoundingClientRect(),height=window.visualViewport?.height??innerHeight;
 dialog.style.top=Math.max(8,Math.min(anchor.bottom+8,Math.max(8,height-dialog.offsetHeight-8)))+'px';
 dialog.style.left=Math.max(8,Math.min(anchor.right-dialog.offsetWidth,innerWidth-dialog.offsetWidth-8))+'px';
}
export function closeRunnerControls(restore=false){
 if(opened()){if(nativePopover)dialog.hidePopover();else dialog.hidden=true;}
 button.setAttribute('aria-expanded','false');
 if(restore){
  const target=panelReturnFocus?.isConnected&&!panelReturnFocus.closest('[hidden]')?panelReturnFocus:button;
  const rect=target.getBoundingClientRect();
  if(rect.top<0||rect.bottom>innerHeight||rect.left<0||rect.right>innerWidth)target.scrollIntoView({block:'nearest',inline:'nearest'});
  target.focus({preventScroll:true});
 }
}
function openRunnerControls(){
 if(opened())return;
 panelReturnFocus=button;
 if(nativePopover)dialog.showPopover();else dialog.hidden=false;
 button.setAttribute('aria-expanded','true');fitPanel();dialog.querySelector('[data-close]').focus({preventScroll:true});
}
function renderMeasurements(){
 dialog.querySelector('[data-memory]').textContent=wasmBytes===null?'Unavailable':(wasmBytes/1048576).toFixed(1)+' MiB';
 dialog.querySelector('[data-time]').textContent=lastRunMs===null?'No completed run':(lastRunMs/1000).toFixed(1)+' s';
}
const intro=document.createElement('dialog');intro.id='runner-intro';intro.setAttribute('aria-labelledby','runner-intro-title');intro.innerHTML='<h2 id="runner-intro-title">Code runs on your device</h2><p>PyTorch and your Python program use this device’s CPU and memory. The runner stays ready between lessons to make later runs faster.</p><p data-time></p><p>Use <strong>Code runner</strong> in the header to change the time or free memory sooner. Your code, predictions, results and plots are kept.</p><button type="button" class="primary" data-back>Continue run</button><button type="button" data-settings>Runner settings</button>';document.body.append(intro);
const recovery=mountRuntimeRecovery({save:saveReadingState,beforeOpen(){const focus=intro.open?origin:opened()?button:document.activeElement;if(intro.open)intro.close('cancel');closeRunnerControls();return focus;},runLabel:'Run code'});
export const runtimeRecovery=recovery;
function state(value,availability){
 phase=value;button.dataset.runnerState=availability;
 const caption={neutral:'not initialised',busy:value==='Starting'?'initialising':'busy',ready:'ready',unavailable:'unavailable'}[availability];
 button.setAttribute('aria-label','Code runner: '+caption);button.title='Code runner: '+caption;
 if(summary.textContent!==value)summary.textContent=value;
 window.dispatchEvent(new CustomEvent('code-runner-state',{detail:value}));
 dialog.querySelector('[data-state]').textContent=({Stopped:'Click Run code in a lesson to start the code runner.',Starting:'Starting the PyTorch runtime…',Running:'Running your Python…',Ready:'Ready to run your Python code.', 'Could not start':'The code runner could not start. Try Run code again.'})[value]||value;
 const focused=document.activeElement,start=dialog.querySelector('[data-start]'),stop=dialog.querySelector('[data-stop]');
 start.hidden=!!worker;stop.hidden=!worker;
 stop.textContent=pending?(pending.preparing?'Stop startup':'Stop run'):'Free memory';
 if(opened()&&focused===start&&start.hidden&&!stop.hidden)stop.focus({preventScroll:true});
 if(opened()&&focused===stop&&stop.hidden&&!start.hidden)start.focus({preventScroll:true});
 renderMeasurements();fitPanel();
}
function touch(){lastUsed=Date.now();clearTimeout(expiry);if(worker&&!pending)expiry=setTimeout(checkIdle,minutes*60000);}
function checkIdle(){if(worker&&!pending&&Date.now()-lastUsed>=minutes*60000)stopRunner('Stopped after inactivity');else if(worker&&!pending)expiry=setTimeout(checkIdle,Math.max(10,minutes*60000-(Date.now()-lastUsed)));}
export function stopRunner(message='Stopped'){
 if(intro.open)intro.close('cancel');
 const job=pending;pending=null;generation++;clearTimeout(expiry);if(job)clearTimeout(job.timer);worker?.terminate();worker=null;wasmBytes=0;state(message,'neutral');job?.callback({type:'cancelled',message});
}
function failure(data){const job=pending;pending=null;clearTimeout(job?.timer);clearTimeout(expiry);worker?.terminate();worker=null;wasmBytes=0;generation++;state('Could not start','unavailable');job?.callback(data);recovery.open();}
function createWorker(){
 if(worker)return;wasmBytes=null;const activeWorker=worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
 activeWorker.onerror=event=>{event.preventDefault();if(worker!==activeWorker)return;failure({type:'error',startup:true,text:event.message||'PyTorch worker could not start.'});};
 activeWorker.onmessage=({data})=>{
  if(worker!==activeWorker)return;const job=pending;if(!job)return;
  if(Object.hasOwn(data,'wasmBytes')){wasmBytes=Number.isSafeInteger(data.wasmBytes)&&data.wasmBytes>=0?data.wasmBytes:null;renderMeasurements();}
  if(data.type==='status'){
   state(data.stage==='loading'?'Starting':'Running','busy');
   if(data.stage==='running'){clearTimeout(job.timer);job.timer=setTimeout(()=>stopRunner('Run stopped after two minutes.'),120000);}
   job.callback(data);return;
  }
  if(data.type==='output'){job.callback(data);return;}
  if(data.startup||data.runtimeLoad){failure(data);return;}
  pending=null;clearTimeout(job.timer);if(data.type==='done'&&!job.preparing)lastRunMs=Math.max(0,performance.now()-job.started);state('Ready','ready');touch();job.callback(data);
 };
}
function begin(data,callback){
 if(pending)throw Error('Another program is running. Stop it before starting another run.');
 clearTimeout(expiry);const next=worker?'Running':'Starting';
 pending={callback,preparing:data.type==='prepare',started:performance.now(),timer:setTimeout(()=>failure({type:'error',startup:true,text:'Startup did not finish within two minutes. Check your connection and retry.'}),120000)};
 try{createWorker();state(next,'busy');worker.postMessage(data);}catch(error){failure({type:'error',startup:true,text:error.message});}
}
export async function execute(data,callback){

 if(!worker&&!acknowledged){
  origin=document.activeElement;intro.querySelector('[data-time]').textContent=`It stops after ${minutes} minutes without a run.`;
  intro.showModal();
  return new Promise(resolve=>{
   const continueRun=()=>{intro.removeEventListener('close',continueRun);if(intro.returnValue==='cancel'){callback({type:'cancelled',message:'Run cancelled.'});resolve();return;}acknowledged=true;try{localStorage.setItem(introKey,'1');}catch{}begin(data,callback);resolve();};intro.returnValue='';intro.addEventListener('close',continueRun,{once:true});
  });
 }
 begin(data,callback);
}
button.onclick=event=>{event.preventDefault();if(opened())closeRunnerControls(true);else openRunnerControls();};
dialog.querySelector('[data-close]').onclick=()=>closeRunnerControls(true);
dialog.addEventListener('toggle',()=>button.setAttribute('aria-expanded',String(opened())));
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&opened()){event.preventDefault();closeRunnerControls(dialog.contains(document.activeElement));}});
document.addEventListener('pointerdown',event=>{if(!nativePopover&&opened()&&!dialog.contains(event.target)&&!button.contains(event.target))closeRunnerControls();});
addEventListener('resize',fitPanel);addEventListener('scroll',fitPanel,{passive:true});window.visualViewport?.addEventListener('resize',fitPanel);
dialog.querySelector('[data-start]').onclick=()=>{
 acknowledged=true;try{localStorage.setItem(introKey,'1');}catch{}
 try{begin({type:'prepare'},()=>{});}catch(error){dialog.querySelector('[data-state]').textContent=error.message;}
};
dialog.querySelector('[data-stop]').onclick=()=>stopRunner();
dialog.querySelector('#runner-idle').value=String(minutes);
dialog.querySelector('#runner-idle').onchange=event=>{const next=Number(event.target.value);if(!choices.includes(next))return;minutes=next;settingSaved=true;try{localStorage.setItem(key,String(minutes));}catch{settingSaved=false;}dialog.querySelector('#runner-idle-help').textContent=settingSaved?'Frees memory after this time without a run. Saved in this browser.':'Applies to this tab. The browser could not save this setting.';if(worker&&!pending)checkIdle();fitPanel();};
intro.addEventListener('cancel',event=>{event.preventDefault();intro.close('cancel');origin?.focus();});intro.querySelector('[data-back]').onclick=()=>intro.close('run');intro.querySelector('[data-settings]').onclick=()=>{intro.close('cancel');openRunnerControls();};
state('Stopped','neutral');
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkIdle();});
addEventListener('pagehide',()=>stopRunner());
const theme=document.querySelector('#theme');
function themeLabel(){theme.textContent=document.documentElement.dataset.theme==='dark'?'Light theme':'Dark theme';}themeLabel();
theme.onclick=()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('pytorch-lab-theme',document.documentElement.dataset.theme);}catch{}themeLabel();};
export const runnerBusy=()=>!!pending||intro.open;
// Observable identity is useful for verifying warm reuse without exposing memory claims.
export const runnerIdentity=()=>({generation,ready:!!worker&&!pending,state:phase});
