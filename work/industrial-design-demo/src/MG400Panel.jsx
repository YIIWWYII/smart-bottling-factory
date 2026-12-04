import MG400ModelMapping from './MG400ModelMapping.jsx';
import MG400ConfigFiles from './MG400ConfigFiles.jsx';
import './mg400-trajectory.css';
import MG400StatusCard from './MG400StatusCard.jsx';
import {bindBlenderMG400} from './mg400Blender.js';
import {createLoadingTable} from './loadingZone';
import {loadingRobotPlacement} from './builtinPlacements';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {api,useTwin} from './TwinState';
import {Modal} from './ui';
import {cameraFrame} from './ActualCameraFeeds';
import {Cable,FolderOpen,RotateCcw,Send,SlidersHorizontal} from 'lucide-react';
import {recognitionCameraId} from '../camera-sources.mjs';
import {setRecognition} from './recognitionState';
import {setLineProduct} from './lineProduct';
import {speakWithAssistantVoice,speechErrorMessage} from './assistantSpeech';
import * as THREE from 'three';
import {createRenderer} from './renderingPolicy';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import './mg400.css';

function JointView({status,modelUrl,mapping,stationBackdrop=false}){
 const host=useRef(),caption=useRef(),resetView=useRef(()=>{}),latest=useRef(status);latest.current=status;
 useEffect(()=>{
  const el=host.current,scene=new THREE.Scene();scene.background=stationBackdrop?null:new THREE.Color(getComputedStyle(host.current).getPropertyValue('--mg400-canvas').trim()||'#e3edf3');
  const renderer=createRenderer({antialias:true,alpha:stationBackdrop});renderer.setPixelRatio(1);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=stationBackdrop?.95:1;el.appendChild(renderer.domElement);
  const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment(),environment=pmrem.fromScene(room,.04);scene.environment=environment.texture;scene.environmentIntensity=stationBackdrop?.75:.8;room.dispose();pmrem.dispose();
  const camera=new THREE.PerspectiveCamera(38,1,.01,10);camera.position.set(.65,.52,.75);const orbit=new OrbitControls(camera,renderer.domElement);orbit.target.set(.13,.2,0);orbit.update();
  scene.add(new THREE.HemisphereLight(stationBackdrop?0xf2f6ff:0xffffff,stationBackdrop?0x647787:0x8795a1,stationBackdrop?.65:.9));const light=new THREE.DirectionalLight(stationBackdrop?0xffe8d3:0xffffff,stationBackdrop?2.2:1.5);light.position.set(...(stationBackdrop?[8,20,12]:[1,2,1]));scene.add(light);
  const themeObserver=new MutationObserver(()=>{if(!stationBackdrop)scene.background.set(getComputedStyle(el).getPropertyValue('--mg400-canvas').trim()||'#e3edf3');});themeObserver.observe(document.querySelector('.demo-shell')||document.documentElement,{attributes:true,attributeFilter:['data-color-mode','class']});
  const table=createLoadingTable(scene);table.position.set(-loadingRobotPlacement.x,-loadingRobotPlacement.y,-loadingRobotPlacement.z);
  const fit=()=>{scene.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(table);if(model)bounds.expandByObject(model);const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),distance=Math.max(size.x,size.y,size.z)*1.9;orbit.target.copy(center);camera.position.copy(center).add(new THREE.Vector3(.8,.6,1.2).normalize().multiplyScalar(distance));camera.near=Math.max(.001,distance/1000);camera.far=Math.max(10,distance*100);camera.updateProjectionMatrix();orbit.update();};
  let model=null,apply=null,disposed=false,modelError=modelUrl?'正在加载 Blender 模型':'上料台已就绪 · 等待导入机械臂模型';
  resetView.current=fit;fit();el.dataset.loadingTable='ready';el.dataset.backgroundMode=stationBackdrop?'shared-station':'configured';el.dataset.modelUrl=modelUrl||'';
  if(modelUrl)new GLTFLoader().loadAsync(modelUrl).then(async gltf=>{if(disposed)return;model=gltf.scene;scene.add(model);const bounds=new THREE.Box3().setFromObject(model);model.position.y-=bounds.min.y;fit();try{apply=await bindBlenderMG400(model,{mapping});modelError='';el.dataset.modelState='ready';}catch(e){modelError=e.message;el.dataset.modelState='mapping-error';}}).catch(e=>{modelError=e.message;el.dataset.modelState='load-error';});
  const grid=new THREE.GridHelper(3,20,0xa2b5c2,0xc8d5de);grid.position.y=-loadingRobotPlacement.y;grid.visible=!stationBackdrop;scene.add(grid);
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(el);resize();let raf,last=0;
  const draw=time=>{raf=requestAnimationFrame(draw);if(document.hidden||time-last<50)return;last=time;const valid=apply?.(latest.current);if(caption.current){caption.current.hidden=stationBackdrop&&!modelError;caption.current.textContent=modelError||(valid?(latest.current?.source==='simulation'?'Blender 模型 · 模拟关节数据':'Blender 模型 · 实际关节反馈'):'等待有效反馈 · 姿态保留');}el.dataset.feedbackAt=valid?String(latest.current.receivedAt):'';renderer.render(scene,camera);};raf=requestAnimationFrame(draw);
  return()=>{disposed=true;cancelAnimationFrame(raf);observer.disconnect();themeObserver.disconnect();orbit.dispose();const materials=new Set();scene.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat().filter(Boolean))materials.add(m);});materials.forEach(m=>m.dispose());environment.dispose();renderer.dispose();renderer.domElement.remove();};
 },[modelUrl,mapping,stationBackdrop]);
 return <div className="mg400-model" ref={host}><span ref={caption}>正在读取模型映射</span>{stationBackdrop&&<button className="joint-view-reset" aria-label="复位机械臂视角" title="复位视角" onClick={()=>resetView.current()}><RotateCcw size={17}/></button>}</div>;
}
const actions=[['enable','使能'],['disable','下使能'],['run','运行工程'],['pause','暂停工程'],['resume','继续工程'],['stop','停止工程'],['clear','清除报警']];
const requiredModes={enable:[4,'仅未使能时可用'],run:[5,'仅已使能且空闲时可用'],pause:[7,'仅运行中可暂停'],resume:[10,'仅暂停后可继续']};

export default function MG400Panel({asset=null,onStatus,showVisual=true,stationMode=false,recognitionPreviewHost=null}){
 const twin=useTwin(),[recognitionMode,setRecognitionMode]=useState('match'),[recognitionResult,setRecognitionResult]=useState(null),[status,setStatus]=useState(null),[draft,setDraft]=useState(null),[trajectoryFile,setTrajectoryFile]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[confirm,setConfirm]=useState(null),[message,setMessage]=useState(''),[speed,setSpeed]=useState(20),[view,setView]=useState('operate');
 const [stationSettings,setStationSettings]=useState(null);
 const [changeover,setChangeover]=useState(null);
 useEffect(()=>{onStatus?.(status);},[status,onStatus]);
 const roles=twin.ops?.user?.roles||[],canConfigure=roles.some(r=>['admin','engineer'].includes(r)),canOperate=roles.some(r=>['admin','engineer','operator'].includes(r));
 const productOfProject=projectName=>/yibao/i.test(String(projectName||''))?'怡宝':/kkkl/i.test(String(projectName||''))?'可口可乐':'未标注品类';
 const onSpeechError=reason=>setError(speechErrorMessage(reason));
 const speakAlert=text=>{speakWithAssistantVoice(text,{onError:onSpeechError});};
 const logAi=detail=>api('/api/ops/ai-log',{detail:String(detail).slice(0,200)}).catch(()=>{});
 // 瓶型识别：和真实相机事件一样，只有一行状态反馈，不弹窗。
 const requestChangeover=async({targetProduct,targetPreset,currentProduct,confidence})=>{
  setChangeover({product:targetProduct,currentProduct,projectName:targetPreset?.projectName||'',confidence});
  speakAlert(`检测到瓶型与当前轨迹不一致，当前是${currentProduct}，识别到${targetProduct}，请确认是否换品`);
  await logAi(`换品判定：识别到 ${targetProduct}，当前轨迹 ${currentProduct}，等待人工确认`);
 };
 const confirmChangeover=async()=>{
  const pending=changeover;if(!pending)return;
  setChangeover(null);
  const targetPreset=trajectoryPresets.find(preset=>preset.projectName===pending.projectName);
  if(!targetPreset||!trajectoryFile){setMessage('没有找到对应的轨迹工程，请先在轨迹工程里导入。');return;}
  setMessage(`正在切换为 ${pending.product} 的轨迹工程…`);
  try{
   const switched=await api('/api/ops/mg400/trajectory',{projectName:targetPreset.projectName,expected:trajectoryFile.content});
   const file=switched.files?.find(item=>item.key==='trajectories');if(file)setTrajectoryFile(file);
   setStatus(previous=>previous?{...previous,config:switched.config}:previous);
   setLineProduct(pending.product==='可口可乐'?'cola':'yibao');
   // 换品后轨迹已经对上，识别结果同步改成一致。
   setRecognition({product:pending.product,match:true,confidence:pending.confidence,at:new Date().toISOString()});
   setMessage(`已切换为 ${pending.product} 的轨迹工程 ${targetPreset.projectName}。`);
   speakWithAssistantVoice(`已切换为${pending.product}的轨迹工程`,{
    onError:onSpeechError,
    onEnd:()=>speakWithAssistantVoice('现在进行产线检测，视觉检测设备在线，机械臂，传送带通电正常。当前品类为桃汁，根据知识库，当前传送带配速需调整为2档，我没有相关操作权限，请在确保周围安全的情况下人工调整传送带参数。',{delay:1000,onError:onSpeechError}),
   });
   await logAi(`换品执行：已切换轨迹工程 ${targetPreset.projectName}（模拟）`);
   api('/api/ops/changeover-log',{from:pending.currentProduct,to:pending.product,project:targetPreset.projectName,result:'成功'}).catch(()=>{});
  }catch(error){
   setMessage('换品未完成：'+error.message);
   await logAi('换品执行失败：'+error.message);
   api('/api/ops/changeover-log',{from:pending.currentProduct,to:pending.product,project:pending.projectName,result:'失败',note:error.message}).catch(()=>{});
  }
 };
 const cancelChangeover=async()=>{
  const pending=changeover;setChangeover(null);
  setMessage('已取消换品，保持当前轨迹。');
  await logAi(`换品取消：识别到 ${pending?.product||'未记录'}，保留当前轨迹`);
  api('/api/ops/changeover-log',{from:pending?.currentProduct,to:pending?.product||'未记录',project:pending?.projectName,result:'失败',note:'人工取消，保留当前轨迹'}).catch(()=>{});
 };
 const recognizeToggle=useRef(false);
  useEffect(()=>{
    const handler=()=>{void simulateBottleRecognition('match');};
    window.addEventListener('hongmou:recognize',handler);
    return()=>window.removeEventListener('hongmou:recognize',handler);
  },[]);
  const simulateBottleRecognition=async kind=>{
  const currentProduct=productOfProject(status?.config?.project||selectedPreset?.projectName);
  const targetProduct=kind==='conflict'?(currentProduct==='可口可乐'?'怡宝':'可口可乐'):(currentProduct==='未标注品类'?'怡宝':currentProduct);
  const targetPreset=trajectoryPresets.find(preset=>productOfProject(preset.projectName)===targetProduct);
  const confidence=kind==='conflict'?0.94:0.96;
  // 先把识别过程和结果放到相机卡片上，停一下再决定是否弹确认。
  setRecognition({pending:true,at:new Date().toISOString()});
  setMessage('瓶型识别中…');
  await new Promise(resolve=>window.setTimeout(resolve,900));
  setRecognition({product:targetProduct,match:kind!=='conflict',confidence,at:new Date().toISOString()});
  await logAi(`瓶型识别：识别到 ${targetProduct}（置信度 ${confidence.toFixed(2)}），当前轨迹对应 ${currentProduct}`);
  if(kind!=='conflict'){
   setMessage(`瓶型识别：${targetProduct}（置信度 ${confidence.toFixed(2)}），与当前轨迹一致，可以继续生产。`);
   return;
  }
  if(!targetPreset||!trajectoryFile){
   setMessage(`瓶型识别：${targetProduct}，与当前轨迹不一致；没有对应的轨迹工程，请先在轨迹工程里导入。`);
   await logAi(`换品判定：识别到 ${targetProduct}，没有对应轨迹工程，未切换`);
   return;
  }
  await new Promise(resolve=>window.setTimeout(resolve,600));
  await requestChangeover({targetProduct,targetPreset,currentProduct,confidence});
 };
 const trajectoryConfig=(()=>{try{return trajectoryFile?JSON.parse(trajectoryFile.content):null;}catch{return null;}})();
 const trajectoryPresets=trajectoryConfig?.controller?.presets||[];
 const project=status?.config?.project||'';
 const selectedPreset=trajectoryPresets.find(preset=>preset.projectName===project);
 const onConfigSaved=(config,files)=>{
  setDraft(config);
  setStatus(previous=>previous?{...previous,config}:previous);
  const file=files?.find(item=>item.key==='trajectories');if(file)setTrajectoryFile(file);
 };
 const trajectoryIdle=Boolean(status?.connected&&status?.online&&Number(status.feedback?.enable_status)===1&&Number(status.feedback?.robot_mode)===5&&(!status.execution?.state||['已停止（反馈空闲）','运行结束（未核验取放结果）','报警中断','启动被拒绝'].includes(status.execution.state)));
 const trajectorySelectable=Boolean(status&&!status.externalControl&&(!status.connected||trajectoryIdle));
 useEffect(()=>{let active=true,timer;const poll=async()=>{try{if(!document.hidden){const s=await api('/api/ops/mg400');if(active){setStatus(s);setDraft(d=>{if(!d)setSpeed(s.feedback?.speed_scaling??s.config.speed??20);return d||s.config;});}}}catch(e){if(active){setError(e.message);setStatus(null);}}finally{if(active)timer=setTimeout(poll,100);}};poll();return()=>{active=false;clearTimeout(timer);};},[]);
 useEffect(()=>{if(!canConfigure)return;let active=true;api('/api/ops/mg400/files').then(data=>{if(!active)return;const file=data.files?.find(item=>item.key==='trajectories');if(file)setTrajectoryFile(file);}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[canConfigure]);
 const send=async(path,body)=>{setBusy(true);setError('');setMessage('');try{const r=await api('/api/ops/mg400/'+path,body);if(r.error){const latest=await api('/api/ops/mg400');setStatus(latest);throw Error(r.error);}if(r.config)setStatus(r);if(path==='execute'&&r.accepted){speedEdited.current=false;const latest=await api('/api/ops/mg400');setStatus(latest);}setMessage(r.message||(path==='prepare'?'请在确认窗口核对后下发':'操作完成'));return r;}catch(e){setError(e.message);}finally{setBusy(false);}};
 const selectTrajectory=async projectName=>{
  const preset=trajectoryPresets.find(item=>item.projectName===projectName);
  if(!preset||!trajectoryFile||!trajectorySelectable){setError('已连接实机时，请先停止工程并确认已上使能且空闲。');return;}
  setBusy(true);setError('');setMessage('');
  try{
   const result=await api('/api/ops/mg400/trajectory',{projectName:preset.projectName,expected:trajectoryFile.content});
   const file=result.files?.find(item=>item.key==='trajectories');if(file)setTrajectoryFile(file);
   setStatus(previous=>previous?{...previous,config:result.config}:previous);
   setMessage(`已选择 ${preset.name}。只更新后续运行工程，没有启动机械臂；请确认该工程已导入控制器。`);
  }catch(e){setError(e.message);}finally{setBusy(false);}
 };
 const prepare=async(action,value)=>{
  if(action==='speed'&&status?.externalControl){if(!Number.isInteger(value)||value<1||value>100){setError('速度比例须为1–100%');return;}setConfirm({action,host:status.config.host,command:`SpeedFactor(${value})`,externalSpeed:value});return;}
  const r=await send('prepare',{action,value});if(r)setConfirm({...r,action});
 };
 const [measuredSpeed,setMeasuredSpeed]=useState(null),previousPose=useRef(null);
 useEffect(()=>{
  const sample=status?.display??status,pose=sample?.feedback?.tool_vector_actual,at=sample?.receivedAt;
  if(!sample?.online||!pose||!Number.isFinite(at)){previousPose.current=null;setMeasuredSpeed(null);return;}
  const previous=previousPose.current;
  if(!previous){previousPose.current={pose,at};return;}
  const dt=at-previous.at;if(dt<80)return;
  setMeasuredSpeed(dt>1500?null:{linear:Math.hypot(...pose.slice(0,3).map((v,i)=>v-previous.pose[i]))*1000/dt,angular:((pose[3]-previous.pose[3]+540)%360-180)*1000/dt});
  previousPose.current={pose,at};
 },[status?.display?.receivedAt,status?.receivedAt,status?.display?.online,status?.online]);
 const display=status?.display??status,simulated=display?.source==='simulation';
 const f=display?.feedback;
 const speedEdited=useRef(false);
 const reportedSpeed=status?.online?status.feedback?.speed_scaling:status?.config?.speed;
 useEffect(()=>{if(!speedEdited.current&&Number.isFinite(reportedSpeed))setSpeed(Math.round(reportedSpeed));},[reportedSpeed]);
 const readouts=(<section className="mg400-readouts"><header><h4>实时数据</h4><span>{simulated?'模拟反馈':status?.online?'反馈在线':'暂无有效反馈'}</span></header><p>来源：{simulated?(display.fallback?'混合模式 · 模拟':'平台模拟数据'):status?.externalControl?'实机 TCP · 测试执行器共享反馈':'实机 TCP'} · 吸气：{f?(BigInt(f.digital_outputs)&2n?'开':'关'):'—'} · 吹气：{f?(BigInt(f.digital_outputs)&1n?'开':'关'):'—'}</p><h5>速度反馈</h5><dl><div><dt>整机速度比例</dt><dd>{f?f.speed_scaling.toFixed(0)+'%':'—'}</dd></div><div><dt>{simulated?'模拟线速度（位置差分）':'实测线速度（位置差分）'}</dt><dd>{measuredSpeed?measuredSpeed.linear.toFixed(2)+' mm/s':'—'}</dd></div><div><dt>{simulated?'模拟旋转速度（位置差分）':'实测旋转速度（位置差分）'}</dt><dd>{measuredSpeed?measuredSpeed.angular.toFixed(2)+' °/s':'—'}</dd></div></dl><h5>关节角度</h5><dl>{['J1','J2','J3','J4'].map((n,i)=><div key={n}><dt>{n}</dt><dd>{f?f.q_actual[i].toFixed(2)+'°':'—'}</dd></div>)}</dl><h5>末端位置</h5><dl>{['X','Y','Z','R'].map((n,i)=><div key={n}><dt>{n}</dt><dd>{f?f.tool_vector_actual[i].toFixed(2)+(i===3?'°':' mm'):'—'}</dd></div>)}</dl><p>报警：{f?(f.error_status||f.robot_mode===9?'存在报警':'未报故障'):'未知'} · 编码：{status?.alarmCodes||'—'}</p><details><summary>全部反馈字段</summary><pre>{f?JSON.stringify(f,null,2):'暂无有效反馈'}</pre></details></section>);
 const commandLabel=confirm?.action==='speed'?'设置速度':actions.find(([key])=>key===confirm?.action)?.[1]||'下发指令';
 const commandProject=confirm?.action==='run'?/^RunScript\((.+)\)$/.exec(confirm.command)?.[1]:null;
 const commandSpeed=confirm?.action==='speed'?/^SpeedFactor\((\d+)\)$/.exec(confirm.command)?.[1]:status?.feedback?.speed_scaling;
 const confirmation=confirm&&<Modal className="mg400-command-modal" eyebrow="上料机械臂 · MG400 实机" title={`确认${commandLabel}`} onClose={()=>{if(!busy)setConfirm(null);}}>
  {(confirm.action==='run'||confirm.action==='speed')&&<dl className="mg400-command-summary">
   {confirm.action==='run'&&<div><dt>运行工程</dt><dd>{commandProject||'未知'}</dd></div>}
   <div><dt>{confirm.action==='speed'?'设定速度比例':'实机反馈速度比例'}</dt><dd>{commandSpeed==null?'未知':`${commandSpeed}%`}</dd></div>
  </dl>}
  <dl className="mg400-command-facts">
   <div><dt>控制器地址</dt><dd>{confirm.host}</dd></div>
   <div><dt>下发指令</dt><dd><code>{confirm.command}</code></dd></div>
  </dl>
  <p className="mg400-command-note">请确认现场允许执行此操作。{confirm.expiresIn&&<span>确认有效期：{confirm.expiresIn} 秒</span>}</p>
  <footer className="mg400-command-actions"><button type="button" disabled={busy} onClick={()=>setConfirm(null)}>取消</button><button type="button" className="mg400-command-primary" disabled={busy} onClick={async()=>{if(confirm.externalSpeed!==undefined)await send('test-speed',{value:confirm.externalSpeed,confirmed:true});else await send('execute',{token:confirm.token,confirmed:true});setConfirm(null);await twin.refresh();}}><Send size={18}/>{busy?'正在下发…':'确认下发'}</button></footer>
 </Modal>;
 const robotAsset=asset||twin.ops?.assets?.find(a=>a.code==='MG400-TEACH-01');
 const stationKey=([action,label])=><button key={action} className={['stop','disable','clear'].includes(action)?'stop-key':action==='pause'?'pause-key':'run-key'} title={requiredModes[action]?.[1]} disabled={busy||!canOperate||simulated||!status?.online||status?.externalControl||(requiredModes[action]&&Number(f?.robot_mode)!==requiredModes[action][0])||(action==='run'&&!status?.config?.project)} onClick={()=>prepare(action)}><span className="physical-key-face"><span aria-hidden="true">{({enable:'●',disable:'○',run:'▶',pause:'Ⅱ',resume:'▶',stop:'■',clear:'↺'})[action]}</span><strong>{label}</strong></span><i/></button>;
 if(stationMode)return <section className="mg400-station-console" aria-label="上料机械臂控制台">
  <header className="preprocess-device-heading">
   <div><small>01 / 上料</small><h2>{robotAsset?.name||'上料机械臂'}</h2></div>
   <div className="preprocess-heading-actions">
    <div className="robot-recognition-controls">
     <button type="button" className="robot-scan-button" title="瓶型识别" aria-label="瓶型识别" onClick={()=>void simulateBottleRecognition('match')}>◈</button>
     <button type="button" className="robot-scan-button" title="瓶型复检" aria-label="瓶型复检" onClick={()=>void simulateBottleRecognition('conflict')}>◐</button>
    </div>
    <div className="preprocess-trajectory-shortcuts" role="group" aria-label="快速切换轨迹">
     {['可口可乐','怡宝'].map(product=>{
      const preset=trajectoryPresets.find(item=>item.name.includes(product==='可口可乐'?'可乐':product)||productOfProject(item.projectName)===product);
      const selected=Boolean(preset&&preset.projectName===project);
      const hint=!canConfigure?'请使用管理员或工程师账号':!preset?'请先导入对应工程':!trajectorySelectable?'实机连接时须已使能且空闲':undefined;
      const isCola=product==='可口可乐';
      const label=isCola?'可乐轨迹':'怡宝轨迹';
      return <button key={product} type="button" aria-label={label} aria-pressed={selected} disabled={Boolean(hint)||busy||selected} title={hint?`${label} · ${hint}`:label} onClick={()=>void selectTrajectory(preset.projectName)}>{isCola?'c':'y'}</button>;
     })}
    </div>
   </div>
  </header>
  {showVisual&&<JointView status={display} mapping={robotAsset?.mg400Mapping} modelUrl={robotAsset?.modelUrl} stationBackdrop/>}
  <div className="mg400-live-monitor">
   <header className="instrument-heading"><SlidersHorizontal size={22}/><h2>机械臂 · 实时数据</h2><span className="control-led"/></header>
   <MG400StatusCard status={{...status,display}} lineSpeed={measuredSpeed?.linear} rotationSpeed={measuredSpeed?.angular}/>
   <details className="mg400-card-code">
    <summary>状态卡关键代码</summary>
    <p><small>以下代码均来自平台项目的 <code>src/MG400StatusCard.jsx</code>。第 1、2 步提前准备。现场可先粘贴第 5 步的返回代码（预留关节卡的位置），再改第 3 步的一个数字，补上第 4 步的一行。</small></p>
    <div><strong>1. 读取有效反馈 · 第 30 行</strong>
     <pre>{'const feedback=valid?display.feedback:null;'}</pre>
     <small>反馈有效才读数；未连接或反馈过期时，卡片不沿用旧数值。</small>
    </div>
    <div><strong>2. 格式化数值 · 第 4 行</strong>
     <pre>{"const readNumber=(value,unit,places=1)=>Number.isFinite(value)?`${value.toFixed(places)} ${unit}`:'—';"}</pre>
     <small>数字保留指定的小数位并加上单位，缺失或无效时显示「—」。</small>
    </div>
    <div><strong>3. 显示关节角度 · 第 18 行</strong>
     <pre>{"value={readNumber(feedback?.q_actual?.[index],'°',2)}"}</pre>
     <small>读取每个关节的角度，显示两位小数和度数单位。现场只把行末的小数位数从 1 改成 2。</small>
    </div>
    <div><strong>4. 放入四张关节卡 · 第 37 行</strong>
     <pre>{'<JointAngleCards feedback={feedback}/>'}</pre>
     <small>把写好的 J1–J4 关节卡放入状态卡，同时把反馈数据传给它。现场直接粘贴这一行。</small>
    </div>
    <div><strong>5. 组装整张状态卡 · 第 34 行</strong>
     <pre>{'return <section className="mg400-status-card" aria-label="上料机械臂状态">'}</pre>
     <small>这是整张卡的外层。下面依次放入标题、速度、关节角度、末端位置、信号和数据来源。</small>
    </div>
   </details>
   <dl className="mg400-connection-facts"><div><dt>设备地址</dt><dd>{status?.config?.host||'未填写'}</dd></div><div><dt>当前工程</dt><dd>{status?.config?.project||'未选择'}</dd></div><div><dt>执行状态</dt><dd>{status?.execution?.state||display?.phase||'未运行'}</dd></div></dl>
   <details className="robot-feedback-details"><summary>全部反馈字段</summary><pre>{f?JSON.stringify(f,null,2):'暂无有效反馈'}</pre></details>
  </div>
  <section className="mg400-station-settings" aria-label="机械臂工程与速度设置"><header className="preprocess-section-heading"><h3>工程与速度设置</h3></header><div className="mg400-project"><label>轨迹工程<select aria-label="轨迹工程" value={project} disabled={!canConfigure||busy||!trajectorySelectable||!trajectoryPresets.length} onChange={event=>void selectTrajectory(event.target.value)}><option value="" disabled>请选择已导入工程</option>{trajectoryPresets.map(preset=><option key={preset.projectName} value={preset.projectName}>{preset.name}</option>)}</select></label>{canConfigure&&<button onClick={()=>setStationSettings('trajectory')}><FolderOpen size={16}/>管理轨迹</button>}</div>{project&&<p className="mg400-project-hint">控制器工程：<code>{selectedPreset?.projectName||project}</code></p>}{status?.connected&&!trajectorySelectable&&<p className="mg400-project-hint">工程切换需等待机械臂已使能且空闲。</p>}<div className="mg400-speed"><label>下发速度比例 <input type="number" min="1" max="100" value={speed} onChange={e=>{speedEdited.current=true;setSpeed(Number(e.target.value));}}/> %</label><button disabled={busy||!canOperate||!status?.online||twin.dataMode==='simulation'} onClick={()=>prepare('speed',speed)}>设置速度</button><small>填写后需确认下发，实际比例以控制器回读为准。</small></div></section>
  <section className="mg400-station-buttons equipment-console" aria-label="机械臂操作按钮"><header className="preprocess-section-heading"><h3>操作按钮</h3><span>{simulated?'模拟模式':'实机控制'}</span></header><div className="console-deck-perspective">
   {simulated&&<div className="robot-key-group"><h4>模拟运行</h4><div className="physical-run-buttons mg400-station-keys">{[['start','开始模拟','▶',display.simulationRunning,()=>send('simulation',{running:true})],['pause','暂停模拟','Ⅱ',!display.simulationRunning,()=>send('simulation',{running:false})]].map(([key,label,icon,disabled,action])=><button key={key} className={key==='start'?'run-key':'pause-key'} disabled={busy||!canOperate||disabled} onClick={action}><span className="physical-key-face"><span aria-hidden="true">{icon}</span><strong>{label}</strong></span><i/></button>)}</div></div>}
   <div className="robot-key-group"><h4>使能与报警</h4><div className="physical-run-buttons mg400-station-keys">{actions.filter(([action])=>['enable','disable','clear'].includes(action)).map(stationKey)}</div></div>
   <div className="robot-key-group"><h4>工程运行</h4><div className="physical-run-buttons mg400-station-keys">{actions.filter(([action])=>['run','pause','resume','stop'].includes(action)).map(stationKey)}</div></div>
   <div className="mg400-station-connection">
    <button type="button" disabled={!status||twin.dataMode==='simulation'||!canConfigure||busy||status.connected||status.externalControl} onClick={()=>status.config?.host?send('connect',{}):setStationSettings('config')}><Cable size={16}/>连接实机</button>
    <button type="button" disabled={!canConfigure||busy||!status?.connected||status?.externalControl} onClick={()=>send('disconnect',{})}>断开实机</button><button type="button" disabled={busy} onClick={async()=>{setBusy(true);setError('');setMessage('');await new Promise(resolve=>window.setTimeout(resolve,600));setMessage(`连接成功（模拟）：控制器 ${status?.config?.host||'192.168.1.6'}:${status?.config?.dashboardPort||29999} 已响应`);setBusy(false);}}>测试连接</button>
    {canConfigure&&<button type="button" onClick={()=>setStationSettings('config')}>通信与协议</button>}
   </div>
  </div></section>
  {error&&<p role="alert">{error}</p>}{!error&&status?.error&&<p role="alert">{status.error}</p>}{message&&<p role="status">{message}</p>}{changeover&&<Modal className="mg400-changeover-modal" eyebrow="瓶型识别结果" title="确认换品" onClose={cancelChangeover}><div className="mg400-changeover-sheet"><dl className="robot-recognition-facts"><div><dt>识别品类</dt><dd>{changeover.product} · 置信度 {Number(changeover.confidence||0).toFixed(2)}</dd></div><div><dt>当前轨迹</dt><dd>{changeover.currentProduct}</dd></div></dl><p>识别结果与当前轨迹不一致，需要切换到 <strong>{changeover.projectName}</strong> 后再继续生产。确认后才执行切换。</p><div className="robot-recognition-confirm"><button type="button" onClick={cancelChangeover}>保持现状</button><button type="button" className="mg400-command-primary" onClick={confirmChangeover}>确认换品</button></div></div></Modal>}{stationSettings&&<Modal className="mg400-settings-modal" title={stationSettings==='trajectory'?'轨迹工程':'通信与协议'} onClose={()=>setStationSettings(null)}>
   <div className="mg400-settings-scroll">
    <div className="mg400-settings-sheet">
     <div className="mg400-panel mg400-settings-content"><MG400ConfigFiles key={stationSettings} scope={stationSettings==='trajectory'?'trajectory':'connection'} canConfigure={canConfigure} connected={status?.connected} robotStatus={status} onSaved={onConfigSaved}/></div>
    </div>
   </div>
  </Modal>}{confirmation}
 </section>;
 return <section className="mg400-panel"><header><div><h3>{asset?.name||'MG400 机械臂'}</h3><span>预处理入口 · {simulated?'平台模拟数据':'TCP 实机接入'}</span></div><strong className={simulated||status?.online?'online':''}>{display?.phase||'读取状态'}</strong></header>
 <nav className="mg400-tabs" aria-label="机械臂工作区"><button aria-pressed={view==='operate'} onClick={()=>setView('operate')}>设备操作</button><button aria-pressed={view==='config'} onClick={()=>setView('config')}>通信与协议</button><button aria-pressed={view==='trajectory'} onClick={()=>setView('trajectory')}>轨迹工程</button><button aria-pressed={view==='model'} onClick={()=>setView('model')}>模型与关节</button></nav>
 {view==='model'&&<MG400ModelMapping asset={asset||twin.ops?.assets?.find(a=>a.code==='MG400-TEACH-01')} canConfigure={canConfigure} onSaved={twin.refresh}/>}
 {view==='operate'&&simulated&&<div className="mg400-actions vision-like-actions"><button disabled={busy||!canOperate||display.simulationRunning} onClick={()=>send('simulation',{running:true})}>开始模拟</button><button disabled={busy||!canOperate||!display.simulationRunning} onClick={()=>send('simulation',{running:false})}>暂停模拟</button><span>模拟关节数据驱动模型；混合模式收到有效实机反馈后自动切换。</span></div>}
 {view==='config'&&<MG400ConfigFiles key="connection" scope="connection" canConfigure={canConfigure} connected={status?.connected} onSaved={onConfigSaved}/>}
 {view==='trajectory'&&<MG400ConfigFiles key="trajectory" scope="trajectory" canConfigure={canConfigure} connected={status?.connected} robotStatus={status} onSaved={onConfigSaved}/>}
 {view==='operate'&&<div className={showVisual?"mg400-console":"mg400-console mg400-console-embedded"}>{showVisual&&<section className="mg400-visual"><header><h4>数字孪生</h4><span>{simulated?('模拟关节数据'):status?.online?'实机反馈':'等待设备连接'}</span></header>{(simulated||status?.connected)?<JointView status={display} mapping={(asset||twin.ops?.assets?.find(a=>a.code==='MG400-TEACH-01'))?.mg400Mapping} modelUrl={asset?asset.modelUrl:twin.ops?.assets?.find(a=>a.code==='MG400-TEACH-01')?.modelUrl}/>:<div className="mg400-model mg400-empty"><div><strong>MG400 机械臂</strong><p>连接后显示实际关节姿态</p><button onClick={()=>setView('config')}>配置连接</button></div></div>}</section>}<div className="mg400-lower"><section className="mg400-operation"><header><h4>运行操作</h4><span>{simulated?(display.fallback?'未接入实机 · 模拟运行':'模拟模式 · 未使用实机'):status?.config?.host||'未连接'}</span></header><div className="mg400-project"><label>轨迹工程<select aria-label="轨迹工程" value={status?.config?.project||''} disabled={!canConfigure||busy||!trajectorySelectable||!trajectoryPresets.length} onChange={event=>void selectTrajectory(event.target.value)}><option value="" disabled>请选择已导入工程</option>{trajectoryPresets.map(preset=><option key={preset.projectName} value={preset.projectName}>{preset.name}</option>)}</select></label>{canConfigure&&<button onClick={()=>setView('trajectory')}>管理轨迹</button>}</div>{status&&!status.connected&&<p className="mg400-project-hint">未连接实机，可先选择后续运行工程；连接后需确认工程已导入控制器。</p>}{canConfigure&&!trajectoryPresets.length&&<p className="mg400-project-hint">尚未配置轨迹预设，请在配置中登记工程。</p>}{status?.connected&&!trajectoryIdle&&<p className="mg400-project-hint">请停止当前工程，并确认机械臂“已上使能 · 空闲”后再切换。</p>}{status?.connected&&trajectoryIdle&&<p className="mg400-project-hint">选择只更新后续运行工程，不会启动运动；工程须已导入控制器。</p>}<div className="mg400-actions">{twin.dataMode==='simulation'&&<span role="status">模拟反馈已接入，模型随下方关节角度变化</span>}{twin.dataMode!=='simulation'&&<button disabled={!canConfigure||busy||status?.connected||!status?.config?.host} onClick={()=>send('connect',{})}>连接实机</button>}<button title="只断开平台通信，不会停止或断电机械臂" disabled={!canConfigure||busy||!status?.connected} onClick={()=>send('disconnect',{})}>断开实机</button>{status?.connected&&<small className="mg400-disconnect-hint">断开仅结束平台通信，不会停止或断电机械臂。</small>}{status?.externalControl&&<button className="mg400-stop" disabled={busy||!canOperate} onClick={()=>send('test-stop',{})}>停止空载测试</button>}{actions.map(([action,label])=><button className={action==='stop'?'mg400-stop':''} key={action} title={requiredModes[action]?.[1]} disabled={busy||!canOperate||!status?.online||status?.externalControl||twin.dataMode==='simulation'||(requiredModes[action]&&Number(status?.feedback?.robot_mode)!==requiredModes[action][0])||(action==='run'&&(!status?.config?.project||['正在下发运行工程','已受理 · 等待运行反馈','启动结果未知'].includes(status?.execution?.state)))} onClick={()=>prepare(action)}>{label}</button>)}</div>{twin.dataMode==='simulation'&&<p className="mg400-result">当前为模拟数据模式，实机改速和点动已禁用。{canConfigure&&<button disabled={busy} onClick={async()=>{setBusy(true);try{await api('/api/ops/data-mode',{mode:'mixed'});await twin.refresh();}catch(e){setError(e.message);}finally{setBusy(false);}}}>切换真实＋模拟，启用实机控制</button>}</p>}<div className="mg400-speed"><label>下发速度比例 <input type="number" min="1" max="100" value={speed} onChange={e=>{speedEdited.current=true;setSpeed(Number(e.target.value));}}/> %</label><button disabled={busy||!canOperate||!status?.online||twin.dataMode==='simulation'} onClick={()=>prepare('speed',speed)}>设置速度</button><small>填写后需确认下发，实际比例以右侧控制器回读为准。</small></div><p className="mg400-result">本次工程：{status?.execution?.project||status?.config?.project||'未选择'} · {status?.execution?.state||'未下发'}</p>{status?.execution?.error&&<p role="alert">{status.execution.error}</p>}{status?.lastAction&&<p className="mg400-project-hint">最近指令：{status.lastAction.command} · {status.lastAction.state}</p>}</section>{readouts}</div></div>}

 {message&&<p role="status">{message}</p>}{(error||status?.error)&&<p role="alert">{error||status.error}{error&&<button type="button" onClick={()=>setError('')}>关闭提示</button>}</p>}
 {confirmation}
 </section>;
}
