// 视觉检测的演示数据与报告结构：一次正常瓶、一次异常瓶（YOLO + PatchCore 联合判定）。
// 真实产线接入后，这里换成检测服务返回的 cameras/detections/scores 即可，报告结构不变。

const cameraIds = ['top', 'side-0', 'side-120', 'side-240'];
const cameraNames = {top: '顶部', 'side-0': '侧面 0°', 'side-120': '侧面 120°', 'side-240': '侧面 240°'};

const camera = (id, extra = {}) => ({cameraId: id, name: cameraNames[id], status: 'pass', defects: [], detections: [], patchcoreScore: 0.12, ...extra});

export function visionDemoRecords(now = new Date()) {
  const at = new Date(now.getTime() - 60 * 1000).toISOString();
  const later = new Date(now.getTime() - 20 * 1000).toISOString();
  return [
    {
      id: 'vision-demo-pass', batchId: 'B-20261129-01', bottleId: '0286', verdict: 'pass', status: 'completed',
      createdAt: at, source: 'demo', demoSource: 'yolo-patchcore', model: 'YOLOv8n + PatchCore',
      conclusion: '通过：四机位未见缺陷（PatchCore 0.12），正常放行。',
      cameras: [
        camera('top', {detections: [{label: 'bottle', score: 0.98}], patchcoreScore: 0.11}),
        camera('side-0', {patchcoreScore: 0.12}),
        camera('side-120', {detections: [{label: 'bottle', score: 0.97}], patchcoreScore: 0.13}),
        camera('side-240', {patchcoreScore: 0.10}),
      ],
    },
    {
      id: 'vision-demo-reject', batchId: 'B-20261129-01', bottleId: '0287', verdict: 'reject', status: 'completed',
      createdAt: later, source: 'demo', demoSource: 'yolo-patchcore', model: 'YOLOv8n + PatchCore',
      conclusion: '不合格：瓶口缺料（PatchCore 0.87），建议隔离并复核。',
      cameras: [
        camera('top', {status: 'reject', defects: ['瓶口缺料'], detections: [{label: '瓶口缺料', score: 0.91, x: 0.38, y: 0.16, w: 0.24, h: 0.18}], patchcoreScore: 0.87}),
        camera('side-0', {patchcoreScore: 0.21}),
        camera('side-120', {status: 'review', defects: ['瓶身划痕'], detections: [{label: '瓶身划痕', score: 0.74, x: 0.44, y: 0.42, w: 0.18, h: 0.30}], patchcoreScore: 0.63}),
        camera('side-240', {patchcoreScore: 0.18}),
      ],
    },
  ];
}

const cameraScore = (camera) => camera.patchcoreScore ?? camera.anomalyScore;
const scoreOf = (record) => {
  const values = (record.cameras || []).map(cameraScore).filter((value) => Number.isFinite(value));
  return values.length ? Math.max(...values) : null;
};

export function buildVisionReport(records = [], threshold = null, sample = false) {
  const bottles = records.map((record) => ({
    id: record.id ?? record.requestId,
    bottleId: record.bottleId,
    batchId: record.batchId,
    verdict: record.verdict,
    status: record.status,
    createdAt: record.createdAt,
    model: record.model || record.engine || null,
    conclusion: record.conclusion || '',
    score: scoreOf(record),
    cameras: (record.cameras || []).map((camera) => ({
      id: camera.cameraId,
      name: cameraNames[camera.cameraId] || camera.cameraId,
      status: camera.status,
      defects: camera.defects || [],
      detections: camera.detections || [],
      score: Number.isFinite(cameraScore(camera)) ? cameraScore(camera) : null,
    })),
  }));
  const scores = bottles.map((bottle) => ({label: bottle.bottleId, value: bottle.score}));
  const batch = records.length
    ? [
        {label: '正常', value: bottles.filter((b) => b.verdict === 'pass').length, tone: 'pass'},
        {label: '待复检', value: bottles.filter((b) => b.verdict === 'review').length, tone: 'review'},
        {label: '不合格', value: bottles.filter((b) => b.verdict === 'reject').length, tone: 'reject'},
      ]
    : [];
  const defects = bottles.flatMap((bottle) => bottle.cameras.flatMap((camera) => camera.defects.map((name) => ({name, camera: camera.name, bottle: bottle.bottleId}))));
  return {
    generatedAt: new Date().toISOString(),
    threshold,
    model: bottles[0]?.model || null,
    sample,
    bottles,
    scores,
    batch,
    defects,
    total: bottles.length,
  };
}
