// 告警分析报告：把平台已有的只读取证（设备设定值/读数、告警与控制日志、知识库命中）
// 组装成一份可渲染的数字化报告。这里不调用任何外部模型，演示时由平台自己扮演智能体。

const beijing = (value) => {
  const time = Date.parse(value);
  return Number.isFinite(time)
    ? new Date(time).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false })
    : '时间未提供';
};
import {stages} from './src/data.js';

const num = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null);
const pct = (value, limit) => (num(value) !== null && num(limit) ? Math.round(((value - limit) / limit) * 1000) / 10 : null);

function parseDetail(detail) {
  const parts = String(detail || '').split(' / ').map((part) => part.trim());
  if (parts.length < 5) return {};
  return {
    station: parts[0] || '',
    metric: parts[1] || '',
    limit: parts[2] || '',
    severity: parts[3] || '',
    source: parts[4] || '',
    advice: parts[5] || '',
  };
}

function labelSeverity(severity) {
  if (/严重|critical/i.test(severity)) return '严重';
  if (/预警|warning/i.test(severity)) return '预警';
  return severity || '告警';
}

function toolSummary(item) {
  const result = item.result || {};
  if (item.tool === 'query_devices') return `匹配设定参数 ${result.matched ?? (result.setpoints || []).length} 项，读数 ${(result.readings || []).length} 条`;
  if (item.tool === 'query_logs') return `未恢复告警 ${result.activeCount ?? 0} 条，历史记录 ${result.logs?.total ?? (result.logs?.items || []).length} 条`;
  if (item.tool === 'search_knowledge') return `命中资料 ${(result.documents || result.hits || []).length} 篇`;
  if (item.tool === 'query_tasks') return `当前任务 ${result.total ?? 0} 项`;
  return '已返回';
}

const TOOL_LABELS = {
  query_devices: '读取设备参数与读数',
  query_logs: '读取告警与操作日志',
  search_knowledge: '检索知识库',
  query_tasks: '读取生产任务',
  query_production: '查询生产记录',
};

/**
 * @param {{alarm:object, context:object, prepared:Array, history?:number[], resolvedAt?:string|null, now?:Date}} input
 */
export function buildAlarmReport({ alarm = {}, context = {}, prepared = [], history = [], resolvedAt = null, now = new Date() } = {}) {
  const detail = parseDetail(alarm.detail);
  const stageName = detail.station || stages[alarm.stageIndex]?.name || '未标注工位';
  const metricName = String(detail.metric || alarm.title || '设备指标')
    .replace(/\s*[-+]?\d+(?:\.\d+)?\s*[^\s\d]*$/, '')
    .replace(/异常.*$/, '')
    .trim() || '设备指标';
  const severity = labelSeverity(detail.severity || alarm.severity);
  const source = detail.source || (alarm.dataSource === 'real' ? '真实遥测' : alarm.dataSource === 'simulation' ? '模拟数据' : '未标注');
  const setting = /设定值/.test(source);
  const value = num(alarm.value);
  const threshold = num(alarm.threshold);
  const direction = /偏高|high/.test(alarm.title || '') ? '高于上限' : /偏低|low/.test(alarm.title || '') ? '低于下限' : '超出范围';
  const overshoot = setting ? pct(value, threshold) : null;

  const devices = prepared.find((item) => item.tool === 'query_devices' && item.status === 'success')?.result;
  const logs = prepared.find((item) => item.tool === 'query_logs' && item.status === 'success')?.result;
  const knowledge = prepared.find((item) => item.tool === 'search_knowledge' && item.status === 'success')?.result;

  const parameter = (devices?.setpoints || []).find((item) => item.station === stageName && item.name === metricName && (!alarm.unit || item.unit === alarm.unit));
  const reading = (devices?.readings || []).find((item) => item.station === stageName && item.metric === metricName && (!alarm.unit || item.unit === alarm.unit) && num(item.value) !== null);
  const historyPoints = (!setting && stages[alarm.stageIndex]?.metric === metricName && Array.isArray(history) ? history : []).map((item, index) => ({
    index,
    value: num(item),
  })).filter((item) => item.value !== null && item.value > 0);
  const distinct = new Set(historyPoints.map((item) => item.value));
  // 设定值告警看的是"允许区间"，读数告警才画趋势；全零或没有变化的序列不画图。
  const chart = distinct.size >= 2
    ? { kind: 'trend', label: metricName, unit: alarm.unit || '', threshold: threshold === null ? null : { value: threshold, label: direction }, points: historyPoints }
    : value !== null && parameter && num(parameter.min) !== null && num(parameter.max) !== null
      ? { kind: 'range', label: metricName, unit: alarm.unit || '', value, min: parameter.min, max: parameter.max, threshold, device: parameter.deviceName || parameter.device, name: parameter.name }
      : null;

  const knowledgeDocs = (() => {
    const raw = knowledge?.documents || knowledge?.hits || [];
    return raw.slice(0, 4).map((doc) => ({
      title: doc.title || doc.name || '平台资料',
      source: doc.source || doc.kind || '知识库',
      snippet: String(doc.snippet || doc.summary || doc.content || '').slice(0, 160),
    }));
  })();

  const steps = [
    { id: 'intent', label: '解析告警意图', detail: `${stageName} / ${metricName}：${direction}`, ms: 68 },
    { id: 'plan', label: '制定任务清单', detail: '取证 → 对照阈值 → 检索规程 → 形成处置建议', ms: 42 },
    { id: 'tools', label: '调用平台工具', detail: prepared.length ? prepared.map((item) => TOOL_LABELS[item.tool] || item.tool).join('、') : '无可用工具调用', ms: 210 },
    { id: 'knowledge', label: '查阅知识与技能', detail: knowledgeDocs.length ? `命中 ${knowledgeDocs.length} 篇资料` : '知识库未返回资料，仅用平台记录判断', ms: 96 },
    { id: 'report', label: '生成分析报告', detail: '汇总事件、依据、判断与处置建议', ms: 54 },
  ];



  const tasks = [
    { title: `确认告警对象：${stageName} / ${metricName}`, status: 'done' },
    { title: '读取当前设定值与现场读数', status: devices ? 'done' : 'skipped' },
    { title: '核对近期告警与人工操作记录', status: logs ? 'done' : 'skipped' },
    { title: '检索适用规程与处置建议', status: knowledgeDocs.length ? 'done' : 'skipped' },
    { title: '形成处置建议并标注不确定性', status: 'done' },
  ];

  const keyFacts = [
    { label: '触发时间', value: beijing(alarm.time) },
    { label: '工位', value: stageName },
    { label: '指标', value: metricName },
    { label: '当前值', value: value === null ? '未提供' : `${value} ${alarm.unit || ''}` },
    { label: '阈值', value: threshold === null ? (detail.limit || '未提供') : `${direction} ${threshold} ${alarm.unit || ''}` },
    { label: '级别', value: severity },
    { label: '来源', value: source },
    { label: '状态', value: resolvedAt ? '已结束' : '未恢复' },
  ];

  const evidence = [
    {
      title: '设备设定与读数',
      items: [
        parameter ? `${parameter.deviceName || parameter.device} · ${parameter.name}：当前 ${parameter.value} ${parameter.unit}（允许 ${parameter.min}–${parameter.max} ${parameter.unit}）` : '未匹配到对应的可调参数记录。',
        reading ? `${reading.station} 读数：${reading.value} ${reading.unit || ''}，来源 ${reading.source || '未标注'}，状态 ${reading.mode || '未标注'}` : '未取得该工位的实时读数。',
      ],
    },
    {
      title: '近期记录',
      items: (logs?.logs?.items || []).slice(0, 4).map((item) => `${item.timeBeijing || beijing(item.time)} · ${item.action || '记录'} · ${item.result || ''}`).concat(
        (logs?.alerts || []).slice(0, 3).map((item) => `未恢复告警：${item.title}（${item.timeBeijing || beijing(item.time)}）`),
      ).slice(0, 5).concat([logs ? `当前未恢复告警 ${logs.activeCount ?? 0} 条。` : '未读取到日志。']),
    },
  ];

  const judgement = value === null || threshold === null
    ? '告警记录未提供完整的结构化读数或阈值。排查时请先核对原始告警明细和设备读数。'
    : setting
    ? `这是「设定值越界」告警：${metricName}被设为 ${value ?? '—'} ${alarm.unit || ''}，${direction} ${threshold ?? ''} ${alarm.unit || ''}${overshoot !== null ? `（超出 ${overshoot}%）` : ''}。它说明参数被设到了范围之外，不等于设备本身故障；实际影响取决于该参数对应的工艺动作是否被执行。`
    : `这是「运行读数」告警：${metricName}读数为 ${value ?? '—'} ${alarm.unit || ''}，${direction} ${threshold ?? ''} ${alarm.unit || ''}。读数来自${source}，需结合设备状态与近期变更判断是持续偏离还是瞬时波动。`;

  const recommendations = [
    { title: '先核对现场状态', detail: `到 ${stageName} 核对 ${metricName} 的实际状态，确认告警是否仍然存在。` },
    ...(setting ? [{ title: '复核参数设定', detail: `确认 ${parameter?.name || metricName} 是否被临时调整；需要恢复时，由具备权限的人员在平台生成调整单并确认执行。` }] : [{ title: '观察读数趋势', detail: '连续观察该工位读数，确认偏差是否持续、是否伴随节拍或质量变化。' }]),
    { title: '复查相关记录', detail: `比对告警前后的人工操作与设备记录，确认偏差是否与参数变更、停机或换型有关。` },
    { title: '记录并闭环', detail: '处理后确认读数回到允许范围，并在告警中标注处理结论；本次分析只读，没有下发任何设备指令。' },
  ];

  const references = [
    ...knowledgeDocs.map((doc) => ({ title: doc.title, source: doc.source, snippet: doc.snippet })),
    ...(detail.advice ? [{ title: '平台告警规则建议', source: 'config/alarm-rules.json', snippet: detail.advice }] : []),
  ];

  const answer = [
    '## 事件概况',
    `${alarm.title || '设备告警'}。${resolvedAt ? '事件已结束，以下为历史事件复盘。' : '截至分析时事件尚未标记恢复。'}`,
    ...(alarm.detail ? [alarm.detail] : []),
    `工位：${stageName}。级别：${severity}。来源：${source}。`,
    ...(value !== null && threshold !== null ? [`触发读数 ${value} ${alarm.unit || ''}，阈值 ${threshold} ${alarm.unit || ''}。`] : []),
    '## 依据',
    ...evidence.flatMap((group) => group.items.filter(Boolean).map((item) => `- ${item}`)),
    '## 初步判断',
    judgement,
    '## 排查建议',
    ...recommendations.map((item, index) => `${index + 1}. ${item.title}：${item.detail}`),
    '## 需人工确认',
    '- 本次分析只读取平台记录，未连接外部模型，也未下发任何设备指令。',
    '- 根因需要现场核对后才能确认；资料不足时按建议执行，不把推断当成结论。',
  ].join('\n');

  return {
    version: 1,
    generatedAt: now.toISOString(),
    generatedAtBeijing: beijing(now.toISOString()),
    alarm: {
      id: alarm.id, title: alarm.title || '设备告警', detail: alarm.detail || '', stageIndex: alarm.stageIndex,
      stageName, metricName, severity, source, value, unit: alarm.unit || '', threshold, direction, overshoot,
      time: alarm.time, timeBeijing: beijing(alarm.time), resolved: !!resolvedAt,
    },
    agent: {
      name: '鸿眸智能体',
      model: '本地演示 · 告警分析',
      steps,
      tasks,
      tools: prepared.map((item) => ({
        name: item.tool,
        label: TOOL_LABELS[item.tool] || item.tool,
        status: item.status,
        summary: item.status === 'success' ? toolSummary(item) : '未取得结果',
        at: item.at,
      })),
    },
    keyFacts,
    series: chart,
    evidence,
    judgement,
    recommendations,
    references,
    answer,
  };
}