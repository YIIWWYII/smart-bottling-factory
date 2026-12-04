import {describeAlarmReading,describeAlarmThreshold} from './alarmRules.js';
import './alarm-report.css';

const severityTone = (severity) => (/严重/.test(severity) ? 'critical' : /预警|关注/.test(severity) ? 'warning' : 'normal');
const formatNumber = new Intl.NumberFormat('zh-CN', {maximumSignificantDigits: 8});
const measure = (value, unit) => `${formatNumber.format(value)}${unit ? ` ${unit}` : ''}`;
const eventTime = new Intl.DateTimeFormat('zh-CN', {timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false});

function LimitChart({alarm, series, comparison}) {
  const {value, threshold, unit} = alarm;
  const {side, limit, label, operator, relation, distance} = comparison;
  const range = series?.kind === 'range' && /设定值/.test(alarm.source) && Number.isFinite(series.min) && Number.isFinite(series.max) && series.min < series.max ? series : null;
  const hasLimit = Number.isFinite(threshold);
  if (!Number.isFinite(value) || (!hasLimit && !range)) return null;
  const figures = [value, ...(hasLimit ? [threshold] : []), ...(range ? [range.min, range.max] : [])];
  const min = Math.min(...figures), max = Math.max(...figures);
  const pad = (max - min || Math.abs(value) || 1) * .13;
  const position = (number) => (number - min + pad) / (max - min + pad * 2) * 100;
  const valueLabel = /设定值/.test(alarm.source) ? '告警设定值' : '告警读数';
  const at = hasLimit ? position(threshold) : 0;
  const band = range ? {left: position(range.min), width: position(range.max) - position(range.min)} : null;
  return <figure className="alarm-report-chart alarm-report-limit" data-relation={relation}>
    <figcaption><strong>{hasLimit ? '阈值对照' : '设定值与允许范围'}</strong>{hasLimit && <span className="alarm-report-relation">{label}</span>}</figcaption>
    <dl className="alarm-report-limit-values">
      <div><dt>{valueLabel}</dt><dd>{measure(value, unit)}</dd></div>
      {hasLimit && <div><dt>{limit}</dt><dd>{measure(threshold, unit)}</dd></div>}
      {range && <div><dt>允许设定范围</dt><dd>{formatNumber.format(range.min)}–{measure(range.max, unit)}</dd></div>}
    </dl>
    <div className="alarm-report-limit-track" aria-hidden="true">
      {band && <i className="alarm-report-allowed-band" style={{left: `${band.left}%`, width: `${band.width}%`}} />}
      {hasLimit && side && <i className="alarm-report-trigger-band" style={{left: `${side === 'high' ? at : 0}%`, width: `${side === 'high' ? 100 - at : at}%`}} />}
      {hasLimit && <i className="alarm-report-limit-tick" style={{left: `${at}%`}} />}
      <i className="alarm-report-value-dot" style={{left: `${position(value)}%`}} />
    </div>
    <div className="alarm-report-legend">
      <span><i className="alarm-report-value-dot" />{valueLabel}</span>
      {hasLimit && <span><i className="alarm-report-limit-tick" />{operator ? `触发条件 ${operator} ${measure(threshold, unit)}` : '记录阈值'}</span>}
      {range && <span><i className="alarm-report-range-key" />允许设定范围</span>}
      {hasLimit && distance > 0 && <span className="alarm-report-distance">距阈值 {measure(distance, unit)}</span>}
    </div>
  </figure>;
}

function Trend({series, comparison}) {
  const points = (series?.points || []).filter((point) => Number.isFinite(point.value) && Number.isFinite(point.index));
  if (points.length < 2) return null;
  const values = points.map((point) => point.value);
  const limit = series.threshold?.value;
  const hasLimit = Number.isFinite(limit);
  const low = Math.min(...values, hasLimit ? limit : Infinity);
  const high = Math.max(...values, hasLimit ? limit : -Infinity);
  const pad = (high - low || Math.abs(high) || 1) * .13;
  const min = low - pad, max = high + pad;
  const width = 460, height = 164, left = 66, right = 14, vertical = 14;
  const first = points[0], last = points.at(-1);
  const x = (point) => left + (width - left - right) * (point.index - first.index) / (last.index - first.index || 1);
  const y = (value) => height - vertical - (value - min) / (max - min) * (height - vertical * 2);
  const path = points.map((point, i) => `${i && points[i - 1].index + 1 === point.index ? 'L' : 'M'}${x(point).toFixed(1)} ${y(point.value).toFixed(1)}`).join(' ');
  const pointState = (value) => !hasLimit ? '' : value === limit ? 'is-reached' : (comparison.side === 'low' && value < limit) || (comparison.side === 'high' && value > limit) ? 'is-past' : '';
  const cutoff = hasLimit && comparison.side ? y(limit) : null;
  return <figure className="alarm-report-chart alarm-report-trend">
    <figcaption><strong>近期采样走势</strong><span>{points.length} 个样本{series.unit ? ` · ${series.unit}` : ''}</span></figcaption>
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${series.label || '指标'}近期 ${points.length} 个样本，按采样顺序`}>
      {cutoff !== null && <rect className="alarm-report-trend-band" x={left} width={width - left - right} y={comparison.side === 'low' ? cutoff : 0} height={comparison.side === 'low' ? height - cutoff : cutoff} />}
      {[low, (low + high) / 2, high].filter((n, i, all) => all.indexOf(n) === i).map((value) => <g key={value}>
        <line className="alarm-report-trend-grid" x1={left} x2={width - right} y1={y(value)} y2={y(value)} />
        <text x={left - 8} y={y(value) + 4} textAnchor="end">{formatNumber.format(value)}</text>
      </g>)}
      {hasLimit && <line className="alarm-report-trend-limit" x1={left} x2={width - right} y1={y(limit)} y2={y(limit)} strokeDasharray="5 4" />}
      <path className="alarm-report-trend-path" d={path} fill="none" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((point) => <circle key={point.index} cx={x(point)} cy={y(point.value)} r="3.6" className={pointState(point.value)}><title>{measure(point.value, series.unit)}</title></circle>)}
    </svg>
    <div className="alarm-report-legend"><span><i className="alarm-report-sample-key" />按采样顺序</span>{hasLimit && <span><i className="alarm-report-limit-tick" />阈值 {measure(limit, series.unit)}</span>}</div>
  </figure>;
}

function ProcessBreakdown({agent}) {
  const groups = [
    {label: '分析任务', entries: agent.tasks, field: 'done', positive: '完成', remaining: '跳过'},
    {label: '工具调用', entries: agent.tools, field: 'success', positive: '成功', remaining: '未成功'},
  ].filter(({entries}) => entries?.length);
  if (!groups.length) return null;
  return <figure className="alarm-report-chart alarm-report-execution">
    <figcaption><strong>本次分析执行</strong><span>任务与工具结果</span></figcaption>
    <ul>{groups.map(({label, entries, field, positive, remaining}) => {
      const n = entries.filter((entry) => entry.status === field).length;
      return <li key={label}>
        <div className="alarm-report-ring" style={{'--progress': `${n / entries.length * 100}%`}} aria-hidden="true"><strong>{n}<small>/{entries.length}</small></strong></div>
        <div><strong>{label}</strong><span>{positive} {n} · {remaining} {entries.length - n}</span></div>
      </li>;
    })}</ul>
  </figure>;
}

function EventTimeline({alarm, generatedAt, resolvedAt}) {
  const events = [
    {label: '告警触发', date: alarm.time, tone: 'trigger'},
    {label: '报告生成', date: generatedAt, tone: 'report'},
    {label: '告警结束', date: resolvedAt, tone: 'end'},
  ].filter(({date}) => date && Number.isFinite(Date.parse(date))).sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  if (events.length < 2) return null;
  return <figure className="alarm-report-chart alarm-report-timeline">
    <figcaption><strong>事件时间线</strong><span>北京时间</span></figcaption>
    <ol>{events.map(({label, date, tone}) => <li key={label} data-tone={tone}><i aria-hidden="true" /><strong>{label}</strong><time dateTime={date}>{eventTime.format(new Date(date))}</time></li>)}</ol>
  </figure>;
}

export default function AlarmReportView({report,resolvedAt}) {
  if (!report) return null;
  const alarm = report.alarm || {};
  const agent = report.agent || {};
  const ended = Boolean(resolvedAt || alarm.resolved);
  const comparison = describeAlarmThreshold(alarm);
  const hasComparison = Number.isFinite(alarm.value) && Number.isFinite(alarm.threshold);
  const title = hasComparison ? alarm.title?.replace(/\s*·\s*(?:偏高|偏低)\s*$/, '') : alarm.title;
  const judgement = hasComparison ? describeAlarmReading(alarm) : report.judgement;
  return <div className="alarm-report-view">
    <header className="alarm-report-head">
      <div className="alarm-report-heading">
        <div className="alarm-report-head-meta"><span>告警分析报告</span><span className={`alarm-report-severity tone-${severityTone(alarm.severity)}`}>{alarm.severity || '告警'}</span></div>
        <h2>{title || '设备告警'}</h2>
        <p>{[alarm.stageName,alarm.metricName,alarm.timeBeijing].filter(Boolean).join(' · ')}</p>
      </div>
      <span className={`alarm-report-state ${ended ? 'is-resolved' : 'is-active'}`}>{ended ? '已结束 · 复盘' : '未恢复'}</span>
    </header>

    <section className="alarm-report-block alarm-report-primary">
      <h3>处置措施</h3>
      <ol className="alarm-report-measures">
        {(report.recommendations || []).map((item) => <li key={item.title}><strong>{item.title}</strong><span>{item.detail}</span></li>)}
      </ol>
    </section>

    <div className="alarm-report-dashboard">
      <LimitChart alarm={alarm} series={report.series} comparison={comparison} />
      <EventTimeline alarm={alarm} generatedAt={report.generatedAt} resolvedAt={resolvedAt} />
      <ProcessBreakdown agent={agent} />
      {report.series?.kind === 'trend' && <Trend series={report.series} comparison={comparison} />}
    </div>

    <details className="alarm-report-details">
      <summary>查看分析过程与依据</summary>
      <section className="alarm-report-kpis">
        {(report.keyFacts || []).map((item) => <div key={item.label}>
          <span>{item.label}</span>
          <strong>{item.label==='状态'&&ended?'已结束':item.label==='阈值'&&Number.isFinite(alarm.threshold)?`${comparison.operator} ${measure(alarm.threshold,alarm.unit)}`.trim():item.value}</strong>
        </div>)}
      </section>

      <section className="alarm-report-block">
        <h3>智能体执行过程</h3>
        <ol className="alarm-report-steps">
          {(agent.steps || []).map((step) => <li key={step.id}>
            <span className="alarm-report-step-dot" aria-hidden="true" />
            <div><strong>{step.label}</strong><small>{step.id === 'intent' && hasComparison ? `${alarm.stageName} / ${alarm.metricName}：${comparison.label}` : step.detail}</small></div>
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
        <p>{judgement}</p>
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
