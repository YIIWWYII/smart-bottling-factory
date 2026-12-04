import {useState} from 'react';
import {visionCameras} from './visionCameras';
import {recognitionCameraId} from '../camera-sources.mjs';
function cameraErrorMessage(error){
 const name=error?.name||'',message=error?.message||'';
 if(/couldn['’]t find video source|could not find video source/i.test(message))return '浏览器未找到可启动的视频源。请检查 USB 连接，或关闭正在使用摄像头的程序后重试。';
 if(name==='NotFoundError'||/requested device not found/i.test(message))return '未检测到可用摄像头。请检查 USB 连接和 Windows 相机应用是否能识别设备。';
 if(name==='NotReadableError'||name==='TrackStartError')return '摄像头无法启动，可能正被其他程序占用。请关闭相机、会议软件或 OBS 后重试。';
 if(name==='NotAllowedError'||name==='PermissionDeniedError')return '浏览器没有摄像头权限。请在浏览器地址栏的网站权限中允许使用摄像头。';
 if(name==='OverconstrainedError')return '摄像头不支持当前请求的参数，请检查设备状态后重试。';
 return message||'无法访问摄像头，请检查浏览器权限和设备连接。';
}
function BrowserCameras({allowed,save,sources}){
 const [devices,setDevices]=useState([]),[selected,setSelected]=useState({}),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const discover=async()=>{setBusy(true);try{
  const media=navigator.mediaDevices;
  if(!media?.enumerateDevices||!media?.getUserMedia)throw Error('请在摄像头所在电脑使用 localhost 打开平台，或使用 HTTPS 地址。');
  const listCameras=async()=> (await media.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.deviceId);
  let list=await listCameras();
  if(!list.length){
   const stream=await media.getUserMedia({video:true,audio:false});
   try{list=await listCameras();}finally{stream.getTracks().forEach(t=>t.stop());}
  }
  setDevices(list);setSelected(Object.fromEntries([...visionCameras,{id:recognitionCameraId}].map(c=>[c.id,sources.find(s=>s.id===c.id&&s.type==='usb')?.url||''])));
  setMessage(list.length?'请选择各机位对应的摄像头。':'没有找到摄像头，请检查连接。');
 }catch(e){setDevices([]);setSelected({});setMessage(cameraErrorMessage(e));}finally{setBusy(false);}};
 const persist=async()=>{setBusy(true);try{
  const values=Object.values(selected).filter(Boolean);if(!values.length||new Set(values).size!==values.length)throw Error('请为机位选择不同的摄像头。');
  if(values.some(id=>!devices.some(d=>d.deviceId===id)))throw Error('摄像头列表已变化，请重新搜索。');
  const keepNetwork=c=>sources.find(source=>source.id===c.id&&source.type!=='usb');const items=visionCameras.map(c=>selected[c.id]?{id:c.id,type:'usb',url:selected[c.id]}:keepNetwork(c)||{id:c.id,type:'usb',url:''});const recognition=selected[recognitionCameraId]?{id:recognitionCameraId,type:'usb',url:selected[recognitionCameraId]}:keepNetwork({id:recognitionCameraId});items.push(recognition||{id:recognitionCameraId,type:'usb',url:''});await save(items);setMessage('四路检测相机和已分配的瓶型识别相机已保存。');
 }catch(e){setMessage(e.message);}finally{setBusy(false);}};
 return <section className="camera-source-settings"><h3>本机 USB 摄像头</h3><p>为四个检测机位和瓶型识别机位分配摄像头。</p><fieldset disabled={!allowed||busy}><button type="button" onClick={discover}>搜索本机摄像头</button>{devices.length>0&&<>{[...visionCameras,{id:recognitionCameraId,label:'瓶型识别相机（第五路）'}].map(c=><label key={c.id}>{c.label}<select value={selected[c.id]||''} onChange={e=>setSelected(s=>({...s,[c.id]:e.target.value}))}><option value="">未分配</option>{devices.map((d,i)=><option key={d.deviceId} value={d.deviceId}>{d.label||'摄像头 '+(i+1)}</option>)}</select></label>)}<button type="button" onClick={persist}>保存机位分配</button></>}</fieldset><p role="status">{message}</p></section>;
}
export default function CameraDiscovery({allowed,save,sources=[]}){
 return <BrowserCameras allowed={allowed} save={save} sources={sources}/>;
}
