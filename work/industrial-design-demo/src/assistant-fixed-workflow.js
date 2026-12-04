export const assistantQuestionsKey = 'hongmou-assistant-fixed-questions-v3';
export const assistantRunsKey = 'hongmou-assistant-workflow-runs-v1';
const openingQuestions = [
  {
    kind: 'robot-parameters', prompt: '当前机械臂的参数',
    answer: '当前机械臂速度倍率为50%，最低倍率为20%，最高倍率为100%，机械臂状态正常',
  },
  {
    kind: 'preprocess', prompt: '预处理',
    answer: '当前点选阶段为预处理，预处理是空瓶灌装前的清洗和吹干，保证灌装洁净。',
  },
];
export const assistantScenarioOptions = [
  ['general', '通用问题'], ['industrial', '工业问题'], ['point-select', '点选设备'],
  ['alarm-report', '告警报告'], ['device-command', '设备操作确认'], ['bottle-match', '瓶型与轨迹'],
  ['robot-parameters', '机械臂参数'], ['preprocess', '预处理工艺'],
  ['alarm-wash', '水洗临界告警'], ['alarm-flame', '火焰传感器告警'], ['vision-check', '视觉检测报告'],
];

export function getDefaultAssistantQuestions() {
  const entries = [
    ...openingQuestions,
    {
      kind: 'general', prompt: '你好',
      answer: '我是鸿眸助手。可以直接问产线、设备和告警，也可以点选页面上的设备再提问。',
      needsConfirmation: false,
    },
    {
      kind: 'industrial', prompt: '介绍一下装瓶产线',
      answer: [
        '结论：本线为 30000 瓶/小时的饮料装瓶产线，从瓶体预处理到仓储共九个工位，当前以模拟数据运行。',
        '',
        '依据：',
        '- 预处理含输送、水洗、风洗三段，检测含气体安全检测、四机位外观检测与二次检测。',
        '- 灌装前由饮料准备工位完成配比，灌装后经装箱、AGV 运输进入仓储。',
        '',
        '风险：任一检测工位下线都会让整线停在下游等待，节拍瓶颈通常在灌装与二次检测。',
        '',
        '建议：演示时优先查看预处理参数与四机位检测结果，其余工位状态可作背景信息。',
      ].join('\n'),
    },
    {
      kind: 'point-select', prompt: '这台设备是做什么的',
      answer: '已读取点选设备的状态、指标和数据来源。可以对它继续问读数含义、报警原因或操作步骤。',
    },
    {
      kind: 'device-command', prompt: '把水洗时间调到 45 秒',
      answer: '已生成一项待确认操作：水洗时间 30 s → 45 s。请核对后选择确认或取消，确认只写入平台记录，不下发设备指令。',
      needsConfirmation: true,
    },
    {
      kind: 'alarm-wash', prompt: '水洗时间到临界值了，分析一下',
      answer: [
        '事件：瓶体预处理 · PT-WASH-01 水洗时间触及上限临界值，级别为严重。',
        '',
        '依据：',
        '- 当前设定值超出 10–40 s 的允许区间，来源为模拟设定值。',
        '- 近期记录显示该参数在半小时内被人工调整过一次。',
        '',
        '判断：设定值越界说明参数被设到范围外，不等同于设备损坏；实际影响取决于喷淋覆盖是否达标。',
        '',
        '建议：',
        '1. 由有权人员把水洗时间恢复到 10–40 s，生成调整单并确认。',
        '2. 抽查该时段瓶体清洗效果，重点看瓶口与瓶底残留。',
        '3. 复查喷淋压力与喷嘴是否堵塞，排除假性延长。',
      ].join('\n'),
    },
    {
      kind: 'alarm-flame', prompt: '火焰传感器报警了，怎么处理',
      answer: [
        '安全优先：火焰传感器触发属于最高等级事件，先停机、断电、疏散，再排查数据。',
        '',
        '处置顺序：',
        '1. 确认现场蜂鸣器与声光报警已启动，人员撤离到安全区。',
        '2. 切断该工位动力电源与气源，停止输送。',
        '3. 用现场灭火器材处置初起火情，火势失控立即拨打火警。',
        '4. 通知安全负责人，记录触发时间、传感器编号与现场照片。',
        '5. 复线前必须由安全负责人确认并书面记录。',
        '',
        '说明：本条为演示流程，实际以现场安全规程与消防预案为准。',
      ].join('\n'),
      needsConfirmation: true,
    },
    {
      kind: 'robot-maintenance', prompt: '生产桃汁饮料时，机械臂无法将饮料瓶吸取到传送带，该如何处置',
      answer: [
        '结论：按知识库，生产桃汁饮料时应使用 yibao01 轨迹工程；当前轨迹与品类不匹配，是吸不到瓶的首要原因。',
        '',
        '依据：《机械臂运维手册》——桃汁瓶型矮胖，吸盘下落高度与瓶口位置和常规瓶不同，轨迹不匹配会表现为悬空吸取或压瓶肩。',
        '',
        '处置顺序：',
        '1. 把轨迹工程切换为 yibao01（本项需要人工确认，助手只有只读权限）。',
        '2. 确认真空压力已建立，检查吸盘、气管与电磁阀是否漏气。',
        '3. 确认瓶子到达取料位、输送节拍与光电信号正常。',
        '4. 切换后先空载试跑一次，再恢复生产。',
        '',
        '需要我发起轨迹切换确认吗？',
      ].join('\n'),
      needsConfirmation: true,
    },
    {
      kind: 'vision-check', prompt: '看看最近一次视觉检测结果',
      answer: [
        '最近一次四机位检测：1 个正常瓶、1 个异常瓶（演示数据）。',
        '',
        '异常瓶：YOLO 检出瓶口缺料，PatchCore 异常分数 0.87，整瓶判定 reject。',
        '',
        '建议：点开详细报告确认缺陷位置与同批次分布；异常品建议隔离，实际剔除情况需现场确认。',
      ].join('\n'),
    },
    {
      kind: 'robot-maintenance', prompt: '机械臂有问题动不了怎么办',
      answer: [
        '可能原因按排查顺序：',
        '1. 机械臂本体故障：使能丢失、报警未清、急停按下。',
        '2. 真空吸取力度不足：吸盘磨损、气管漏气、电磁阀未动作。',
        '3. 瓶子没到位：输送节拍异常、光电信号没触发。',
        '4. 轨迹文件与当前品类不一致：换品后没有切轨迹。',
        '',
        '平台核对：当前轨迹工程与最近一次瓶型识别结果正在比对，请稍候。',
        '处置：先确认轨迹是否一致，再检查真空与到位信号。',
      ].join('\n'),
      needsConfirmation: false,
    },
  ];
  return entries.map((item, index) => {
    const configured = { ...item, id: `question-${index + 1}`, number: index + 1, needsConfirmation: Boolean(item.needsConfirmation) };
    return { ...configured, workflow: assistantScenarioTemplate(configured) };
  });
}

export function readAssistantQuestions() {
  try {
    const current = localStorage.getItem(assistantQuestionsKey);
    const stored = JSON.parse(current ?? localStorage.getItem('hongmou-assistant-fixed-questions-v2') ?? localStorage.getItem('hongmou-assistant-fixed-questions-v1') ?? 'null');
    if (Array.isArray(stored) && stored.length) {
      const defaults = getDefaultAssistantQuestions();
      const entries = stored
        .filter(item => item && typeof item.prompt === 'string' && typeof item.answer === 'string')
        .map((item, index) => ({
          ...item,
          id: `question-${index + 1}`,
          number: index + 1,
          needsConfirmation: Boolean(item.needsConfirmation),
          kind: assistantScenarioOptions.some(([kind]) => kind === item.kind) ? item.kind : defaults.find(preset => preset.prompt === item.prompt)?.kind || 'general',
        }));
      if (entries.length) {
        // 新版本追加的演示场景按 prompt 合并进来，不覆盖用户已保存的条目。
        const known = new Set(entries.map(item => item.prompt));
        const additions = defaults.filter(item => ['alarm-wash', 'alarm-flame', 'vision-check'].includes(item.kind) && !known.has(item.prompt));
        const remaining = [...entries];
        const first = current !== null ? [] : openingQuestions.map(preset => {
          const index = remaining.findIndex(item => item.prompt === preset.prompt);
          if (index === -1) return { ...preset, needsConfirmation: false };
          const [saved] = remaining.splice(index, 1);
          const previousDefault = preset.kind === 'robot-parameters'
            ? '当前机械臂速度倍率为 50%，可调范围为 20%–100%，机械臂状态正常。需要调整速度时，请结合当前工序和现场安全要求操作。'
            : '当前点选阶段为预处理。预处理包括空瓶灌装前的清洗和吹干，减少瓶内残留杂质与水滴，保证后续灌装洁净。流程中可关注空瓶到位、清洗喷淋、吹干气流和输送状态；确认瓶体洁净干燥后，再进入灌装工序。';
          const workflow = readScenarioWorkflow(saved);
          const previousTemplate = assistantScenarioTemplate(saved);
          const isCustomWorkflow = JSON.stringify(workflow) !== JSON.stringify(previousTemplate);
          return {
            ...saved,
            kind: preset.kind,
            answer: saved.answer === previousDefault ? preset.answer : saved.answer,
            workflow: isCustomWorkflow ? workflow : undefined,
          };
        });
        const merged = [...first, ...remaining, ...additions].map((item, index) => ({ ...item, id: `question-${index + 1}`, number: index + 1 }));
        return merged.map(item => ({ ...item, workflow: readScenarioWorkflow(item) }));
      }
    }
  } catch {}
  return getDefaultAssistantQuestions();
}

export function readAssistantRuns() {
  try {
    const stored = JSON.parse(localStorage.getItem(assistantRunsKey) || '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export function resolveAssistantQuestion(text, entries) {
  const raw = String(text || '');
  const leadingSpaces = raw.match(/^[ \u3000]+/)?.[0].length;
  const prefix = raw.match(/^(\d+)(?=$|\s)/)?.[1];
  const number = leadingSpaces ?? (prefix === undefined ? null : Number(prefix));
  return { number, entry: entries.find(item => Number(item.number) === number) || null };
}


function scenarioDetails(kind, target) {
  const details = {
    'bottle-match': { title: '瓶型与轨迹匹配', steps: [['识别瓶型', '怡宝'], ['核对轨迹', '怡宝轨迹，匹配'], ['模拟人工换品', '当前轨迹切换为可乐'], ['再次核对', '怡宝瓶型与可乐轨迹不匹配，建议切换回怡宝轨迹']] },
    'alarm-report': { title: '告警分析报告', steps: [['整理告警案例', '按工位和告警类型归类'], ['梳理排查项', '核对阈值、趋势和关联设备'], ['整理处置建议', '已生成报告内容']] },
    'device-command': { title: '设备操作二次确认', steps: [['整理操作上下文', target || '未点选设备'], ['生成操作建议', '已准备变更建议']] },
    'point-select': { title: '点选设备问答', steps: [['读取点选对象', target || '未点选设备，使用预设问题'], ['工具 · 设备档案', '读取状态、指标与数据来源'], ['匹配设备说明', '已选中预设说明']] },
    industrial: { title: '工业知识问答', steps: [['匹配工艺资料', '已选中预设知识条目'], ['知识库 · 工艺规程', '命中 1 条，按版本引用'], ['技能 · 结构化输出', '结论 / 依据 / 风险 / 建议']] },
    'robot-parameters': {
      title: '查询机械臂参数',
      steps: [
        ['定位设备', '预处理工位 · MG400 机械臂'],
        ['读取状态和速度倍率', '速度倍率 50%，机械臂状态正常'],
        ['核对速度倍率范围', '本场景设定范围为 20%–100%'],
        ['查阅运维资料', '《机械臂运维手册》· 权限说明'],
      ],
      tools: [
        ['query_robot_status · 读取机械臂状态', '速度倍率 50%，机械臂状态正常'],
        ['query_devices · 查询速度倍率范围', '最低倍率 20%，最高倍率 100%'],
        ['search_knowledge · 检索知识库', '《机械臂运维手册》· 变更轨迹需人工确认，本次仅查询参数'],
      ],
    },
    preprocess: {
      title: '说明预处理工艺',
      steps: [
        ['定位当前工位', '瓶体预处理'],
        ['核对工序顺序', '输送 → 水洗 → 风洗'],
        ['查阅工位说明', '《工位说明》· 预处理阶段'],
      ],
      tools: [
        ['query_devices · 查询预处理设备', '已匹配输送带、水洗和风洗设备'],
        ['search_knowledge · 检索知识库', '《工位说明》· 水洗去除瓶内外残留，风洗吹干残液。可查看输送速度、水洗时间和风洗时间'],
      ],
    },
    'robot-maintenance': {
      title: '机械臂运维处置',
      steps: [
        ['读取运维提问', '桃汁饮料 · 吸瓶失败'],
        ['工具 · 读取机器人状态', '当前轨迹工程与真空压力'],
        ['知识库 · 机械臂运维手册', '桃汁对应 yibao01，命中 1 条'],
        ['技能 · 故障处置', '按"轨迹 → 真空 → 到位 → 对中"顺序排查'],
        ['判断执行权限', '助手只读，切换轨迹需人工确认'],
        ['生成处置建议', '待人工确认后切换轨迹'],
      ],
    },
    'alarm-wash': {
      title: '水洗时间临界告警',
      steps: [
        ['读取告警事件', 'PT-WASH-01 水洗时间到达临界值'],
        ['核对设定值与读数', '设定值触及上限阈值，读数同步偏高'],
        ['知识库 · 清洗工艺', '命中清洗覆盖与喷淋时间要求'],
        ['技能 · 告警分析', '按当前情况 / 依据 / 原因 / 建议输出'],
        ['判断影响面', '影响瓶体清洗效果，暂未波及检测工位'],
        ['生成处置建议', '建议复核喷淋压力并恢复设定值'],
      ],
    },
    'alarm-flame': {
      title: '火焰传感器告警',
      steps: [
        ['读取告警事件', '火焰传感器触发，安全等级最高'],
        ['核对设备与联锁状态', '确认产线停机与联锁状态'],
        ['知识库 · 安全规程', '命中火灾处置与疏散要求'],
        ['技能 · 告警分析', '安全优先，先停机再排查'],
        ['判断影响面', '涉及整线安全，需立即人工确认现场'],
        ['生成处置建议', '停机、断电、疏散并通知安全负责人'],
      ],
    },
    'vision-check': {
      title: '视觉检测结果报告',
      steps: [
        ['读取检测记录', '四机位检测结果与判定'],
        ['核对模型输出', 'YOLO 缺陷框与 PatchCore 异常分数'],
        ['关联批次与工艺', '定位同批次历史检测'],
        ['生成简要结论', '给出放行或复检建议'],
      ],
    },
    general: { title: '通用问题问答', steps: [] },
  };
  return details[kind] || details.general;
}

export function assistantScenarioTemplate(entry, selectedTarget = '{设备}') {
  const scenarioKind = entry.kind || 'general';
  const scenario = scenarioDetails(scenarioKind, selectedTarget);
  const confirmation = {
    title: '问题{编号} · 待确认操作',
    before: '未提交',
    value: '等待人工确认',
    reason: scenarioKind === 'bottle-match' ? '当前轨迹与识别瓶型不一致。本卡只记录人工换品确认，不向设备发送真实指令。' : '本卡只记录确认或取消结果，不向设备发送指令。',
  };
  return {
    title: scenario.title,
    steps: scenario.steps,
    tasks: [['接收用户问题'], ['解析序号并选择场景 {编号}'], ...scenario.steps.map(([title]) => [title]), ['整理回复']],
    tools: [['会话入口', '已创建本次任务记录'], ['问题序号路由', '问题{编号} · {场景}'], ...(scenario.tools || scenario.steps), ['问答节点', '已读取对应答复']],
    confirmation,
  };
}

function readScenarioWorkflow(entry) {
  const fallback = assistantScenarioTemplate(entry);
  const workflow = entry.workflow;
  if (!workflow) return fallback;
  const rows = (key, width) => Array.isArray(workflow[key])
    ? workflow[key].filter(row => Array.isArray(row) && typeof row[0] === 'string' && row[0].trim())
      .map(row => Array.from({ length: width }, (_, index) => typeof row[index] === 'string' ? row[index] : ''))
    : fallback[key];
  return {
    title: typeof workflow.title === 'string' ? workflow.title : fallback.title,
    steps: rows('steps', 2), tasks: rows('tasks', 1), tools: rows('tools', 2),
    confirmation: Object.fromEntries(Object.entries(fallback.confirmation).map(([key, value]) => [key,
      typeof workflow.confirmation?.[key] === 'string' ? workflow.confirmation[key] : value,
    ])),
  };
}

export function createAssistantWorkflowRun({ text, entry, route, target, selectedTarget }) {
  const id = globalThis.crypto?.randomUUID?.() || `run-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const createdAt = new Date().toISOString();
  const scenarioKind = entry.kind || 'general';
  const workflow = entry.workflow || assistantScenarioTemplate(entry, selectedTarget || '');
  const variables = { '设备': selectedTarget || '未点选设备', '编号': entry.number, '场景': entry.prompt };
  const fill = (text = '') => text.replace(/\{(设备|编号|场景)\}/g, (_, name) => variables[name]);
  const confirmation = entry.needsConfirmation ? {
    ...Object.fromEntries(Object.entries(workflow.confirmation).map(([key, value]) => [key, fill(value)])),
    id: `${id}-confirmation`,
    status: 'pending',
  } : null;
  const tasks = [
    ...workflow.tasks.map(([title], index) => ({ id: `task-${index}`, title: fill(title), status: 'completed' })),
    ...(confirmation ? [{ id: 'confirm', title: '等待人工二次确认', status: 'waiting' }] : []),
  ];
  const toolCalls = [
    ...workflow.tools.map(([name, result], index) => ({ id: `tool-${index}`, name: fill(name), result: fill(result), status: 'success' })),
    ...(confirmation ? [{ id: 'confirm-card', name: '人工确认节点', result: '确认卡已生成，等待选择', status: 'waiting' }] : []),
  ];
  return {
    id,
    createdAt,
    input: text,
    number: entry.number,
    prompt: entry.prompt,
    answer: fill(entry.answer),
    route,
    target: target || '',
    tasks,
    toolCalls,
    confirmation,
    scenario: { kind: scenarioKind, title: fill(workflow.title), steps: workflow.steps.map(([name, result]) => [fill(name), fill(result)]) },
    status: confirmation ? 'waiting' : 'completed',
  };
}

export function assistantWorkflowStages(run) {
  return Math.max(
    run.tasks.filter(task => task.status === 'completed').length,
    run.toolCalls.filter(tool => tool.status !== 'waiting').length,
    run.scenario?.steps?.length || 0,
  );
}