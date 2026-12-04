import './alarm-report.css';

const severityTone = (severity) => (/严重/.test(severity) ? 'critical' : /预警/.test(severity) ? 'warning' : 'normal');

function RangeBar({series}) {
  const {min, max, value, unit} = series;
  const span = (max - min) || 1;
  const ratio = Math.min(1, Math.max(0, ((value ?? min) - min) / span));
  const out = typeof value === 'number' && (value < min || value > max);
  return <div className="alarm-report-chart">
    <div className="alarm-report-range-ends"><span>下限 {min} {unit}</span><span>允许区间</span><span>上限 {max} {unit}</span></div>
    <div className="alarm-report-range" role="img" aria-label={`${series.name} 允许区间 ${min}–${max} ${unit}，当前 ${value} ${unit}`}>
      <div className="alarm-report-range-band" />
      <span className={`alarm-report-range-marker ${out ? 'is-out' : ''}`} style={{left: `${ratio * 100}%`}}><em>{value} {unit}</em></span>
    </div>
    <p className="alarm-report-chart-note">{series.device} · {series.name} 的允许区间 {min}–{max} {unit}；当前 {value} {unit}{out ? '，已超出允许区间' : ''}。</p>
  </div>;
}

function Trend({series}) {
  const points = series?.points || [];
  if (points.length < 2) return null;
  const values = points.map((p) => p.value);
  const limit = series.threshold?.value;
  const max = Math.max(...values, limit ?? -Infinity) * 1.12 || 1;
  const min = Math.min(...values, limit ?? Infinity) * 0.88 || 0;
  const span = max - min || 1;
  const width = 560, height = 170, padX = 42, padY = 18;
  const step = (width - padX - 12) / (points.length - 1);
  const x = (i) => padX + step * i;
  const y = (v) => height - padY - ((v - min) / span) * (height - padY * 2);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(' ');
  const last = points[points.length - 1];
  return <div className="alarm-report-chart">
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${series.label} 最近 ${points.length} 次记录，纵轴 ${series.unit}`}>
      {[0, 0.5, 1].map((ratio) => {
        const value = min + span * ratio;
        return <g key={ratio}>
          <line x1={padX} x2={width - 12} y1={y(value)} y2={y(value)} stroke="#dbe5ee" />
          <text x={padX - 6} y={y(value) + 4} textAnchor="end">{Math.round(value)}</text>
        </g>;
      })}
      {limit !== null && limit !== undefined && <g>
        <line x1={padX} x2={width - 12} y1={y(limit)} y2={y(limit)} stroke="#d9534f" strokeDasharray="6 4" />
        <text x={width - 14} y={y(limit) - 6} textAnchor="end" fill="#b23b37">{series.threshold.label || '阈值'} {limit}{series.unit}</text>
      </g>}
      <path d={path} fill="none" stroke="#2863ba" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.value)} r="3.2" fill={y(p.value) < y(limit ?? min) ? '#2863ba' : '#d9534f'} />)}
      <circle cx={x(points.length - 1)} cy={y(last.value)} r="5" fill="none" stroke="#2863ba" strokeWidth="2" />
    </svg>
    <p className="alarm-report-chart-note">最近 {points.length} 次采样 · 当前 {last.value} {series.unit}{limit !== null && limit !== undefined ? ` · 阈值 ${limit} ${series.unit}` : ''}</p>
  </div>;
}

export default function AlarmReportView({report,resolvedAt}) {
  if (!report) return null;
  const alarm = report.alarm || {};
  const agent = report.agent || {};
  const ended = Boolean(resolvedAt || alarm.resolved);
  return <div className="alarm-report-view">
    <header className="alarm-report-head">
      <div>
        <span className={`alarm-report-severity tone-${severityTone(alarm.severity)}`}>{alarm.severity}</span>
        <h2>{alarm.title}</h2>
        <p>{alarm.stageName} · {alarm.metricName} · {alarm.timeBeijing}</p>
      </div>
      <span className={`alarm-report-state ${ended ? 'is-resolved' : 'is-active'}`}>{ended ? '已结束 · 复盘' : '未恢复'}</span>
    </header>

    <section className="alarm-report-block alarm-report-primary">
      <h3>处置措施</h3>
      <ol className="alarm-report-measures">
        {(report.recommendations || []).map((item) => <li key={item.title}><strong>{item.title}</strong><span>{item.detail}</span></li>)}
      </ol>
    </section>

    <details className="alarm-report-details">
      <summary>查看分析过程与依据</summary>
      <section className="alarm-report-kpis">
        {(report.keyFacts || []).map((item) => <div key={item.label}>
          <span>{item.label}</span>
          <strong>{item.label==='状态'&&ended?'已结束':item.value}</strong>
        </div>)}
      </section>

      {report.series?.kind === 'trend' ? <Trend series={report.series} /> : report.series?.kind === 'range' ? <RangeBar series={report.series} /> : null}

      <section className="alarm-report-block">
        <h3>智能体执行过程</h3>
        <ol className="alarm-report-steps">
          {(agent.steps || []).map((step) => <li key={step.id}>
            <span className="alarm-report-step-dot" aria-hidden="true" />
            <div><strong>{step.label}</strong><small>{step.detail}</small></div>
            <em>{typeof step.ms === 'number' ? step.ms + ' ms' : ''}</em>
          </li>)}
        </ol>
        <div className="alarm-report-agent-meta">
          <span>任务清单 {(agent.tasks || []).length} 项</span>
          <span>工具调用 {(agent.tools || []).length} 次</span>
          <span>模型 {agent.model}</span>
        </div>
        <ul className="alarm-report-tasks">
          {(agent.tasks || []).map((task) => <li key={task.title}>
            <span className={`alarm-report-task-state ${task.status === 'done' ? 'is-done' : 'is-skip'}`}>{task.status === 'done' ? '完成' : '跳过'}</span>
            {task.title}
          </li>)}
        </ul>
      </section>

      <section className="alarm-report-block">
        <h3>取证与依据</h3>
        {(report.evidence || []).map((group) => <div key={group.title} className="alarm-report-evidence">
          <h4>{group.title}</h4>
          <ul>{group.items.map((item, i) => <li key={i}>{item}</li>)}</ul>
        </div>)}
        {(agent.tools || []).length > 0 && <div className="alarm-report-tools">
          {agent.tools.map((tool) => <span key={tool.name} className={`alarm-report-tool ${tool.status === 'success' ? 'is-ok' : 'is-fail'}`}>
            {tool.label} · {tool.summary}
          </span>)}
        </div>}
      </section>

      <section className="alarm-report-block">
        <h3>初步判断</h3>
        <p>{report.judgement}</p>
      </section>

      {(report.references || []).length > 0 && <section className="alarm-report-block">
        <h3>参考资料</h3>
        <ul className="alarm-report-refs">
          {report.references.map((item, i) => <li key={i}><strong>{item.title}</strong><small>{item.source}</small><p>{item.snippet}</p></li>)}
        </ul>
      </section>}

    </details>

    <footer className="alarm-report-foot">演示环境：分析由平台本地的模拟智能体完成，只读取平台记录，未调用外部模型，也未下发任何设备指令。</footer>
  </div>;
}
