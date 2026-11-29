import {useEffect,useState} from 'react';
import {api} from './TwinState';
import './vision-report.css';

const verdictText = {pass: '通过', review: '待复检', reject: '不合格', missing: '缺图', error: '检测异常'};

function CameraTile({camera, threshold}) {
  const score = camera.score;
  const over = Number.isFinite(threshold) && Number.isFinite(score) && score >= threshold;
  return <figure className={`vision-cam ${camera.status === 'pass' ? 'is-pass' : camera.status === 'reject' ? 'is-reject' : camera.status === 'review' ? 'is-review' : 'is-idle'}`}>
    <div className="vision-cam-frame" role="img" aria-label={`${camera.name}机位画面，缺陷 ${camera.defects.length} 处`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <rect x="0" y="0" width="100" height="100" fill="#0f2233" opacity="0.06" />
        <ellipse cx="50" cy="52" rx="22" ry="34" fill="#cfe3f2" opacity="0.65" />
        <rect x="42" y="14" width="16" height="10" rx="2" fill="#cfe3f2" opacity="0.65" />
        {camera.detections.map((box, index) => <g key={index}>
          <rect x={`${(box.x ?? .35) * 100}`} y={`${(box.y ?? .35) * 100}`} width={`${(box.w ?? .3) * 100}`} height={`${(box.h ?? .3) * 100}`}
            fill="none" stroke={camera.status === 'pass' ? '#3ba88f' : '#d9534f'} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
          <text x={`${(box.x ?? .35) * 100 + 1}`} y={`${(box.y ?? .35) * 100 + 5}`} fontSize="4.4" fill={camera.status === 'pass' ? '#1f7a5e' : '#b23b37'}>{box.label}</text>
        </g>)}
      </svg>
      <span className="vision-cam-tag">{verdictText[camera.status] || camera.status}</span>
    </div>
    <figcaption>
      <strong>{camera.name}</strong>
      <span className={over ? 'is-over' : ''}>{Number.isFinite(score) ? `PatchCore ${score.toFixed(2)}` : '无分数'}</span>
    </figcaption>
  </figure>;
}

export default function VisionReportView({recordId = ''}){
  const [report,setReport]=useState(null),[error,setError]=useState('');
  useEffect(()=>{
    let live=true;
    setReport(null);setError('');
    api('/api/ai/integrations/vision-report'+(recordId?'?recordId='+encodeURIComponent(recordId):'')).then((data)=>{if(live){setReport(data);setError('');}}).catch((e)=>{if(live)setError(e.message);});
    return ()=>{live=false;};
  },[recordId]);
  if(error) return <div className="vision-report"><p role="alert" className="vision-report-error">报告读取失败：{error}</p></div>;
  if(!report) return <div className="vision-report"><p role="status">正在生成报告…</p></div>;
  const threshold=report.threshold;
  return <div className="vision-report">
    <header className="vision-report-head">
      <div>
        <small>视觉检测详细报告</small>
        <h2>四机位联合检测</h2>
        <p>{report.sample?'示例报告':'检测记录'} · {report.model?`模型 ${report.model} · `:''}{Number.isFinite(threshold)?`异常阈值 ${threshold.toFixed(2)} · `:''}共 {report.total} 个瓶子</p>
      </div>
      <span className="vision-report-time">{new Date(report.generatedAt).toLocaleString('zh-CN',{hour12:false})}</span>
    </header>

    <section className="vision-report-summary">
      {report.batch.map((item) => <div key={item.label} data-tone={item.tone}><span>{item.label}</span><strong>{item.value}</strong></div>)}
    </section>

    <section className="vision-report-chart">
      <h3>PatchCore 异常分数（按瓶）</h3>
      <div className="vision-score-bars">
        {report.scores.map((item) => <div key={item.label} className="vision-score-row">
          <span>{item.label}</span>
          <div className="vision-score-track">
            <i style={{width: `${Math.min(100, (item.value ?? 0) * 100)}%`}} data-over={Number.isFinite(threshold)&&Number.isFinite(item.value)&&item.value>=threshold} />
            {Number.isFinite(threshold)&&<b style={{left: `${threshold * 100}%`}} title={`阈值 ${threshold}`} />}
          </div>
          <em>{Number.isFinite(item.value) ? item.value.toFixed(2) : '—'}</em>
        </div>)}
      </div>
      <p className="vision-report-note">整瓶判定以本次联合检测记录为准。未提供分数的记录不参与阈值比较。</p>
    </section>

    {report.bottles.map((bottle) => <section key={bottle.id} className={`vision-bottle is-${bottle.verdict}`}>
      <header>
        <div>
          <strong>瓶号 {bottle.bottleId}</strong>
          <small>{bottle.batchId} · {new Date(bottle.createdAt).toLocaleTimeString('zh-CN',{hour12:false})}</small>
        </div>
        <span className="vision-bottle-verdict">{verdictText[bottle.verdict] || bottle.verdict}</span>
      </header>
      <p className="vision-bottle-conclusion">{bottle.conclusion}</p>
      <div className="vision-cam-grid">{bottle.cameras.map((camera) => <CameraTile key={camera.id} camera={camera} threshold={threshold} />)}</div>
      {bottle.cameras.some((camera) => camera.defects.length > 0) && <ul className="vision-defect-list">
        {bottle.cameras.flatMap((camera) => camera.defects.map((name) => <li key={camera.id + name}>{camera.name}：{name}</li>))}
      </ul>}
    </section>)}

    <footer className="vision-report-foot">{report.sample?'此页为固定样例，不计入生产历史。':'本次报告引用关联检测记录。机位示意图不作为原始图像。'}</footer>
  </div>;
}
