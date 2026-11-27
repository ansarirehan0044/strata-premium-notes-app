import React, { useState } from 'react';
import {
  TrendingUp,
  Plus,
  Trash2,
  Sparkles,
  RefreshCw,
  Save,
  BookOpen,
  AlertCircle,
  BarChart2,
  PieChart,
  Sliders,
} from 'lucide-react';
import { type Note } from '../types';
import { generateText, type AIConfig } from '../utils/aiService';

interface TrackerEditorProps {
  note: Note;
  onUpdateNote: (note: Note) => void;
  darkMode: boolean;
}

interface SubjectData {
  name: string;
  marks: number[];
  classAverage: number;
}

interface TrackerData {
  milestones: string[];
  subjects: SubjectData[];
  aiReport: string;
  rowLabel?: string;
  columnLabel?: string;
  benchmarkLabel?: string;
  unit?: string;
  showBenchmark?: boolean;
  showGrades?: boolean;
}

const PALETTE = [
  '#C5A46D', // Muted Gold
  '#E8E5DE', // Bone White
  '#A88954', // Deep Gold
  '#A3A3A3', // Silver Gray
  '#D4B684', // Light Gold
  '#6E7175', // Slate Charcoal
];

export const TrackerEditor: React.FC<TrackerEditorProps> = ({ note, onUpdateNote }) => {
  const [data, setData] = useState<TrackerData>(() => {
    try {
      const parsed = JSON.parse(note.content);
      if (parsed.milestones && parsed.subjects) {
        return parsed;
      }
    } catch {}
    return {
      milestones: [],
      subjects: [],
      aiReport: '',
      rowLabel: 'Metric',
      columnLabel: 'Interval',
      benchmarkLabel: 'Target',
      unit: '',
      showBenchmark: true,
      showGrades: false,
    };
  });

  const [activeTab, setActiveTab] = useState<'charts' | 'data' | 'report'>('charts');
  const [activeChartType, setActiveChartType] = useState<'line' | 'bar' | 'radar'>('line');
  const [reportLoading, setReportLoading] = useState(false);
  const [editingReport, setEditingReport] = useState(false);
  const [tempReport, setTempReport] = useState('');
  const [hoveredPoint, setHoveredPoint] = useState<{
    subject: string;
    milestoneIndex: number;
    val: number;
    x: number;
    y: number;
  } | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const [setupTitle, setSetupTitle] = useState(note.title || 'Progress Tracker');
  const [setupRowLabel, setSetupRowLabel] = useState('Metric');
  const [setupColumnLabel, setSetupColumnLabel] = useState('Interval');
  const [setupBenchmarkLabel, setSetupBenchmarkLabel] = useState('Target');
  const [setupUnit, setSetupUnit] = useState('%');
  const [setupShowBenchmark, setSetupShowBenchmark] = useState(true);
  const [setupShowGrades, setSetupShowGrades] = useState(false);
  const [setupMilestonesInput, setSetupMilestonesInput] = useState('');
  const [setupSubjectsInput, setSetupSubjectsInput] = useState('');

  const saveData = (updatedData: TrackerData) => {
    setData(updatedData);
    onUpdateNote({
      ...note,
      content: JSON.stringify(updatedData),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleInitialize = () => {
    const milestones = setupMilestonesInput
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);

    const subjectNames = setupSubjectsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (milestones.length === 0) {
      alert('Please enter at least one column/interval name.');
      return;
    }
    if (subjectNames.length === 0) {
      alert('Please enter at least one row/metric name.');
      return;
    }

    const subjects = subjectNames.map((name) => ({
      name,
      marks: Array(milestones.length).fill(0),
      classAverage: 0,
    }));

    const initializedData: TrackerData = {
      milestones,
      subjects,
      aiReport: '',
      rowLabel: setupRowLabel,
      columnLabel: setupColumnLabel,
      benchmarkLabel: setupBenchmarkLabel,
      unit: setupUnit,
      showBenchmark: setupShowBenchmark,
      showGrades: setupShowGrades,
    };

    saveData(initializedData);

    onUpdateNote({
      ...note,
      title: setupTitle,
      content: JSON.stringify(initializedData),
      updatedAt: new Date().toISOString(),
    });

    setActiveTab('data');
  };

  const rowLabel = data.rowLabel || 'Metric';
  const columnLabel = data.columnLabel || 'Interval';
  const benchmarkLabel = data.benchmarkLabel || 'Target';
  const unit = data.unit !== undefined ? data.unit : '%';
  const showBenchmark = data.showBenchmark !== false;
  const showGrades = data.showGrades !== false;

  const allValues: number[] = [];
  data.subjects.forEach((s) => {
    s.marks.forEach((m) => {
      if (typeof m === 'number' && !isNaN(m)) allValues.push(m);
    });
    if (typeof s.classAverage === 'number' && !isNaN(s.classAverage)) allValues.push(s.classAverage);
  });
  const maxVal = allValues.length > 0 ? Math.max(...allValues, 10) : 100;
  const scaleMax = Math.ceil(maxVal / 10) * 10;

  const formatValue = (val: number | string) => {
    if (unit === '$') return `$${val}`;
    return `${val}${unit}`;
  };

  const handleMarkChange = (subjIdx: number, milestoneIdx: number, val: string) => {
    const num = parseFloat(val) || 0;
    const newSubjects = [...data.subjects];
    newSubjects[subjIdx].marks[milestoneIdx] = num;
    saveData({ ...data, subjects: newSubjects });
  };

  const handleAverageChange = (subjIdx: number, val: string) => {
    const num = parseFloat(val) || 0;
    const newSubjects = [...data.subjects];
    newSubjects[subjIdx].classAverage = num;
    saveData({ ...data, subjects: newSubjects });
  };

  const handleSubjectNameChange = (subjIdx: number, newName: string) => {
    const newSubjects = [...data.subjects];
    newSubjects[subjIdx].name = newName;
    saveData({ ...data, subjects: newSubjects });
  };

  const handleMilestoneNameChange = (milestoneIdx: number, newName: string) => {
    const newMilestones = [...data.milestones];
    newMilestones[milestoneIdx] = newName;
    saveData({ ...data, milestones: newMilestones });
  };

  const addSubject = () => {
    const name = window.prompt(`Enter new ${rowLabel.toLowerCase()} name:`);
    if (!name || !name.trim()) return;
    const initialMarks = Array(data.milestones.length).fill(75);
    saveData({
      ...data,
      subjects: [...data.subjects, { name: name.trim(), marks: initialMarks, classAverage: 75 }],
    });
  };

  const removeSubject = (subjIdx: number) => {
    if (!window.confirm(`Remove ${data.subjects[subjIdx].name}?`)) return;
    const newSubjects = data.subjects.filter((_, idx) => idx !== subjIdx);
    saveData({ ...data, subjects: newSubjects });
  };

  const addMilestone = () => {
    const name = window.prompt(`Enter ${columnLabel.toLowerCase()} name:`);
    if (!name || !name.trim()) return;
    const newMilestones = [...data.milestones, name.trim()];
    const newSubjects = data.subjects.map((s) => {
      const lastMark = s.marks[s.marks.length - 1] ?? 75;
      return { ...s, marks: [...s.marks, lastMark] };
    });
    saveData({ ...data, milestones: newMilestones, subjects: newSubjects });
  };

  const removeMilestone = (milestoneIdx: number) => {
    if (data.milestones.length <= 1) {
      alert(`You must keep at least one ${columnLabel.toLowerCase()}.`);
      return;
    }
    if (!window.confirm(`Remove ${columnLabel.toLowerCase()} "${data.milestones[milestoneIdx]}"?`)) return;
    const newMilestones = data.milestones.filter((_, idx) => idx !== milestoneIdx);
    const newSubjects = data.subjects.map((s) => ({
      ...s,
      marks: s.marks.filter((_, idx) => idx !== milestoneIdx),
    }));
    saveData({ ...data, milestones: newMilestones, subjects: newSubjects });
  };

  const generateLocalReport = (): string => {
    const { milestones, subjects } = data;
    if (subjects.length === 0 || milestones.length === 0) {
      return `# No Data Available\n\nPlease add ${rowLabel.toLowerCase()}s and ${columnLabel.toLowerCase()}s first.`;
    }

    const latestIdx = milestones.length - 1;
    const milestoneAverages = milestones.map((_, mIdx) => {
      const sum = subjects.reduce((acc, s) => acc + (s.marks[mIdx] ?? 0), 0);
      return sum / subjects.length;
    });

    let overallTrend = 'Stable';
    if (milestoneAverages.length > 1) {
      const diff = milestoneAverages[latestIdx] - milestoneAverages[0];
      const threshold = scaleMax * 0.03;
      if (diff > threshold) overallTrend = 'Upward';
      else if (diff < -threshold) overallTrend = 'Declining';
    }

    const topPerforming = subjects
      .map((s) => ({ name: s.name, lastMark: s.marks[latestIdx] ?? 0 }))
      .filter((s) => s.lastMark >= scaleMax * 0.85)
      .map((s) => s.name);

    const areasNeedingAttention = subjects
      .map((s) => ({ name: s.name, lastMark: s.marks[latestIdx] ?? 0, avg: s.classAverage }))
      .filter((s) => s.lastMark < scaleMax * 0.7 || (showBenchmark && s.lastMark < s.avg))
      .map(
        (s) =>
          `${s.name} (Latest: ${formatValue(s.lastMark)}${showBenchmark ? `, Target: ${formatValue(s.avg)}` : ''})`
      );

    const insights: string[] = [];
    const continuousDropSubjects: string[] = [];
    subjects.forEach((s) => {
      if (s.marks.length >= 3) {
        const len = s.marks.length;
        if (s.marks[len - 1] < s.marks[len - 2] && s.marks[len - 2] < s.marks[len - 3]) {
          continuousDropSubjects.push(s.name);
        }
      }
    });

    if (continuousDropSubjects.length > 0) {
      insights.push(
        `**Declining Trajectory:** Performance in ${continuousDropSubjects.join(', ')} declined across three consecutive periods.`
      );
    } else {
      insights.push(`**Consistency:** Tracked metrics maintain stable trends across evaluation periods.`);
    }

    let nextPeriodAvgPrediction = 75;
    const predictionsList: string[] = [];
    subjects.forEach((s) => {
      const len = s.marks.length;
      if (len >= 2) {
        const diff = s.marks[len - 1] - s.marks[len - 2];
        const nextPred = Math.min(scaleMax, Math.max(0, Math.round(s.marks[len - 1] + diff)));
        predictionsList.push(
          `* **${s.name}:** Projecting **${formatValue(nextPred)}** (${diff >= 0 ? '+' : ''}${formatValue(diff)} trend).`
        );
      } else {
        predictionsList.push(`* **${s.name}:** Projecting **${formatValue(s.marks[latestIdx] || 75)}**.`);
      }
    });

    if (milestoneAverages.length >= 2) {
      const diff = milestoneAverages[latestIdx] - milestoneAverages[latestIdx - 1];
      nextPeriodAvgPrediction = Math.min(scaleMax, Math.max(0, Math.round(milestoneAverages[latestIdx] + diff)));
    } else {
      nextPeriodAvgPrediction = Math.round(milestoneAverages[latestIdx] || 75);
    }

    let markdown = `# Progress Analysis Report: ${note.title || 'Tracker'}\n\n`;
    markdown += `## 1. Tabular Breakdown\n\n`;
    markdown += `| ${rowLabel} | Latest Value | ${showBenchmark ? `${benchmarkLabel} | ` : ''}Trend |\n`;
    markdown += `| :--- | :---: | ${showBenchmark ? ':---: | ' : ''}:---: |\n`;
    subjects.forEach((s) => {
      const trendSymbol =
        s.marks.length > 1 && s.marks[latestIdx] > s.marks[latestIdx - 1]
          ? 'UP'
          : s.marks.length > 1 && s.marks[latestIdx] < s.marks[latestIdx - 1]
            ? 'DOWN'
            : 'FLAT';
      markdown += `| ${s.name} | ${formatValue(s.marks[latestIdx])} | ${showBenchmark ? `${formatValue(s.classAverage)} | ` : ''}${trendSymbol} |\n`;
    });
    markdown += `\n## 2. Core Analysis\n`;
    markdown += `* **Overall Trend:** ${overallTrend}\n`;
    markdown += `* **Top Performing ${rowLabel}s:** ${topPerforming.length > 0 ? topPerforming.join(', ') : 'None currently meeting top benchmark'}\n`;
    markdown += `* **Attention Required:** ${areasNeedingAttention.length > 0 ? areasNeedingAttention.join(', ') : 'All metrics performing adequately relative to targets'}\n\n`;
    markdown += `## 3. Key Insights\n`;
    insights.forEach((ins) => {
      markdown += `* ${ins}\n`;
    });
    markdown += `\n## 4. Projections\n`;
    markdown += `* **Next Period Average Projection:** **${formatValue(nextPeriodAvgPrediction)}**\n`;
    predictionsList.forEach((pred) => {
      markdown += `${pred}\n`;
    });

    return markdown;
  };

  const handleGenerateReport = async () => {
    setReportLoading(true);
    const apiProvider = localStorage.getItem('aura_ai_provider') || 'gemini';
    const apiKey = localStorage.getItem('aura_gemini_api_key') || '';

    try {
      if (apiProvider === 'gemini' && apiKey.trim() !== '') {
        const prompt = `Analyze my progress tracking data for "${note.title}".
We are tracking "${rowLabel}" values over different "${columnLabel}" periods.
The unit is "${unit}" and the benchmark target is "${benchmarkLabel}".

Current data JSON:
${JSON.stringify({ milestones: data.milestones, subjects: data.subjects }, null, 2)}

Write a clear, concise, and direct Markdown analysis report with these 4 sections:
## 1. Tabular Breakdown
## 2. Core Analysis
## 3. Key Insights
## 4. Projections`;

        const config: AIConfig = {
          provider: 'gemini',
          apiKey,
          ollamaUrl: '',
          ollamaModel: '',
        };

        const aiOutput = await generateText({
          config,
          prompt,
          systemInstruction:
            'You are a professional data analyst. Output a concise, structured markdown report analyzing progress metrics without fluff.',
        });

        saveData({ ...data, aiReport: aiOutput });
      } else {
        const localOutput = generateLocalReport();
        saveData({ ...data, aiReport: localOutput });
      }
    } catch (e: any) {
      console.error(e);
      const localOutput = generateLocalReport();
      saveData({
        ...data,
        aiReport: `${localOutput}\n\n*Note: AI generation failed (${e.message}). Reverted to local analytical calculations.*`,
      });
    } finally {
      setReportLoading(false);
    }
  };

  const renderLineChart = () => {
    const width = 600;
    const height = 280;
    const padL = 50;
    const padR = 20;
    const padT = 20;
    const padB = 40;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;
    const milestonesCount = data.milestones.length;
    if (milestonesCount === 0 || data.subjects.length === 0) return null;

    const getX = (idx: number) => {
      if (milestonesCount <= 1) return padL + chartW / 2;
      return padL + (idx / (milestonesCount - 1)) * chartW;
    };
    const getY = (val: number) => padT + (1 - val / scaleMax) * chartH;

    const gridLines = [];
    const step = scaleMax / 5;
    for (let i = 0; i <= 5; i++) {
      const val = Math.round(i * step);
      const y = getY(val);
      gridLines.push(
        <g key={`grid-${val}`}>
          <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#2B2E31" strokeWidth={1} />
          <text x={padL - 10} y={y + 4} textAnchor="end" className="text-[10px] fill-[#A3A3A3] font-mono">
            {formatValue(val)}
          </text>
        </g>
      );
    }

    const subjectPaths = data.subjects.map((s, subjIdx) => {
      const color = PALETTE[subjIdx % PALETTE.length];
      const points = s.marks.map((m, mIdx) => ({ x: getX(mIdx), y: getY(m) }));
      const d = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

      return (
        <g key={`subj-${s.name}`}>
          <path d={d} fill="none" stroke={color} strokeWidth={2} />
          {s.marks.map((m, mIdx) => {
            const x = getX(mIdx);
            const y = getY(m);
            const isHovered =
              hoveredPoint && hoveredPoint.subject === s.name && hoveredPoint.milestoneIndex === mIdx;

            return (
              <rect
                key={`dot-${s.name}-${mIdx}`}
                x={x - (isHovered ? 4 : 3)}
                y={y - (isHovered ? 4 : 3)}
                width={isHovered ? 8 : 6}
                height={isHovered ? 8 : 6}
                fill={color}
                stroke="#101112"
                strokeWidth={1.5}
                className="cursor-pointer"
                onMouseEnter={() =>
                  setHoveredPoint({
                    subject: s.name,
                    milestoneIndex: mIdx,
                    val: m,
                    x: x - 45,
                    y: y - 40,
                  })
                }
                onMouseLeave={() => setHoveredPoint(null)}
              />
            );
          })}
        </g>
      );
    });

    const xLabels = data.milestones.map((m, idx) => (
      <text key={`x-label-${idx}`} x={getX(idx)} y={height - padB + 20} textAnchor="middle" className="text-[10px] fill-[#A3A3A3] font-mono">
        {m}
      </text>
    ));

    return (
      <div className="relative w-full overflow-x-auto select-none">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[550px] h-auto overflow-visible">
          {gridLines}
          {subjectPaths}
          {xLabels}
          {hoveredPoint && (
            <g>
              <rect
                x={hoveredPoint.x}
                y={hoveredPoint.y}
                width={96}
                height={26}
                rx={0}
                fill="#101112"
                stroke="#C5A46D"
                strokeWidth={1}
              />
              <text
                x={hoveredPoint.x + 48}
                y={hoveredPoint.y + 17}
                textAnchor="middle"
                className="text-[10px] font-mono font-semibold fill-[#E8E5DE]"
              >
                {hoveredPoint.subject}: {formatValue(hoveredPoint.val)}
              </text>
            </g>
          )}
        </svg>
      </div>
    );
  };

  const renderBarChart = () => {
    const width = 600;
    const height = 280;
    const padL = 50;
    const padR = 20;
    const padT = 20;
    const padB = 40;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;
    const subjectsCount = data.subjects.length;
    if (subjectsCount === 0) return null;

    const latestIdx = data.milestones.length - 1;
    const getY = (val: number) => padT + (1 - val / scaleMax) * chartH;

    const gridLines = [];
    const step = scaleMax / 5;
    for (let i = 0; i <= 5; i++) {
      const val = Math.round(i * step);
      const y = getY(val);
      gridLines.push(
        <g key={`grid-${val}`}>
          <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#2B2E31" strokeWidth={1} />
          <text x={padL - 10} y={y + 4} textAnchor="end" className="text-[10px] fill-[#A3A3A3] font-mono">
            {formatValue(val)}
          </text>
        </g>
      );
    }

    const groupWidth = chartW / subjectsCount;
    const barWidth = Math.min(24, groupWidth * 0.35);
    const gap = 4;

    const bars = data.subjects.map((s, idx) => {
      const groupX = showBenchmark
        ? padL + idx * groupWidth + (groupWidth - (barWidth * 2 + gap)) / 2
        : padL + idx * groupWidth + (groupWidth - barWidth) / 2;
      const latestMark = s.marks[latestIdx] ?? 0;
      const classAverage = s.classAverage;
      const studentBarH = (latestMark / scaleMax) * chartH;
      const classBarH = (classAverage / scaleMax) * chartH;

      return (
        <g key={`bar-group-${s.name}`}>
          <rect
            x={groupX}
            y={getY(latestMark)}
            width={barWidth}
            height={studentBarH}
            rx={0}
            fill={PALETTE[idx % PALETTE.length]}
          />
          <text
            x={groupX + barWidth / 2}
            y={getY(latestMark) - 6}
            textAnchor="middle"
            className="text-[9px] font-mono font-semibold fill-[#E8E5DE]"
          >
            {formatValue(latestMark)}
          </text>

          {showBenchmark && (
            <>
              <rect
                x={groupX + barWidth + gap}
                y={getY(classAverage)}
                width={barWidth}
                height={classBarH}
                rx={0}
                fill="#3A3E42"
              />
              <text
                x={groupX + barWidth + gap + barWidth / 2}
                y={getY(classAverage) - 6}
                textAnchor="middle"
                className="text-[9px] font-mono fill-[#A3A3A3]"
              >
                {formatValue(classAverage)}
              </text>
            </>
          )}

          <text
            x={padL + idx * groupWidth + groupWidth / 2}
            y={height - padB + 20}
            textAnchor="middle"
            className="text-[10px] fill-[#A3A3A3] font-mono"
          >
            {s.name}
          </text>
        </g>
      );
    });

    return (
      <div className="relative w-full overflow-x-auto select-none">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[550px] h-auto overflow-visible">
          {gridLines}
          {bars}
        </svg>
      </div>
    );
  };

  const renderRadarChart = () => {
    const width = 400;
    const height = 300;
    const cx = width / 2;
    const cy = height / 2;
    const r = 95;
    const subjectsCount = data.subjects.length;

    if (subjectsCount < 3) {
      return (
        <div className="flex items-center justify-center h-48 text-center text-xs text-[#A3A3A3]">
          <AlertCircle className="w-4 h-4 mr-2 text-[#C5A46D]" /> Add at least 3 {rowLabel.toLowerCase()}s to render the Radar Profile.
        </div>
      );
    }

    const latestIdx = data.milestones.length - 1;
    const getAngle = (idx: number) => (idx * 2 * Math.PI) / subjectsCount - Math.PI / 2;

    const grids = [];
    for (let j = 1; j <= 5; j++) {
      const radius = (j / 5) * r;
      const points = [];
      for (let i = 0; i < subjectsCount; i++) {
        const angle = getAngle(i);
        points.push(`${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`);
      }
      grids.push(<polygon key={`radar-grid-${j}`} points={points.join(' ')} fill="none" stroke="#2B2E31" strokeWidth={1} />);
    }

    const axes = [];
    for (let i = 0; i < subjectsCount; i++) {
      const angle = getAngle(i);
      const ax = cx + r * Math.cos(angle);
      const ay = cy + r * Math.sin(angle);
      const s = data.subjects[i];
      const textRadius = r + 15;
      const tx = cx + textRadius * Math.cos(angle);
      const ty = cy + textRadius * Math.sin(angle) + 4;
      const anchor = Math.abs(Math.cos(angle)) < 0.1 ? 'middle' : Math.cos(angle) > 0 ? 'start' : 'end';

      axes.push(
        <g key={`axis-${i}`}>
          <line x1={cx} y1={cy} x2={ax} y2={ay} stroke="#2B2E31" strokeWidth={1} />
          <text x={tx} y={ty} textAnchor={anchor} className="text-[9px] fill-[#E8E5DE] font-mono">
            {s.name} ({formatValue(s.marks[latestIdx])})
          </text>
        </g>
      );
    }

    const studentPoints = data.subjects.map((s, idx) => {
      const mark = s.marks[latestIdx] ?? 0;
      const radius = (mark / scaleMax) * r;
      const angle = getAngle(idx);
      return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
    });

    const studentPolygonStr = studentPoints.map((p) => `${p.x},${p.y}`).join(' ');

    return (
      <div className="w-full flex justify-center select-none py-2">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[360px] h-auto overflow-visible">
          {grids}
          {axes}
          <polygon points={studentPolygonStr} fill="rgba(197, 164, 109, 0.2)" stroke="#C5A46D" strokeWidth={2} />
          {studentPoints.map((p, idx) => (
            <rect key={`radar-dot-${idx}`} x={p.x - 2.5} y={p.y - 2.5} width={5} height={5} fill="#C5A46D" />
          ))}
        </svg>
      </div>
    );
  };

  const isSetupNeeded = data.milestones.length === 0 || data.subjects.length === 0;

  if (isSetupNeeded) {
    return (
      <div className="flex-1 h-full flex items-center justify-center bg-[#101112] p-8 overflow-y-auto">
        <div className="w-full max-w-2xl bg-[#1C1E20] border border-[#2B2E31] p-8 flex flex-col gap-6 select-text">
          <div className="flex items-center gap-3 pb-4 border-b border-[#2B2E31]">
            <div className="w-10 h-10 border border-[#C5A46D] bg-[#101112] flex items-center justify-center text-[#C5A46D] shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#E8E5DE]">Configure Progress Tracker</h2>
              <p className="text-xs text-[#A3A3A3]">
                Define your tracked metrics, intervals, and target benchmarks.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                Tracker Title
              </label>
              <input
                type="text"
                value={setupTitle}
                onChange={(e) => setSetupTitle(e.target.value)}
                placeholder="e.g. Q4 Engineering KPIs"
                className="w-full text-xs bg-[#101112] border border-[#2B2E31] focus:border-[#C5A46D] px-3 py-2 text-[#E8E5DE] outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                Row Label
              </label>
              <input
                type="text"
                value={setupRowLabel}
                onChange={(e) => setSetupRowLabel(e.target.value)}
                placeholder="e.g. Metric, Subject"
                className="w-full text-xs bg-[#101112] border border-[#2B2E31] focus:border-[#C5A46D] px-3 py-2 text-[#E8E5DE] outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                Column Label
              </label>
              <input
                type="text"
                value={setupColumnLabel}
                onChange={(e) => setSetupColumnLabel(e.target.value)}
                placeholder="e.g. Week, Milestone"
                className="w-full text-xs bg-[#101112] border border-[#2B2E31] focus:border-[#C5A46D] px-3 py-2 text-[#E8E5DE] outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                Target Label
              </label>
              <input
                type="text"
                value={setupBenchmarkLabel}
                onChange={(e) => setSetupBenchmarkLabel(e.target.value)}
                placeholder="e.g. Target, Goal"
                className="w-full text-xs bg-[#101112] border border-[#2B2E31] focus:border-[#C5A46D] px-3 py-2 text-[#E8E5DE] outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                Unit Symbol
              </label>
              <input
                type="text"
                value={setupUnit}
                onChange={(e) => setSetupUnit(e.target.value)}
                placeholder="e.g. %, $, kg"
                className="w-full text-xs bg-[#101112] border border-[#2B2E31] focus:border-[#C5A46D] px-3 py-2 text-[#E8E5DE] outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                Columns / Intervals (comma-separated)
              </label>
              <textarea
                value={setupMilestonesInput}
                onChange={(e) => setSetupMilestonesInput(e.target.value)}
                rows={2}
                placeholder="Week 1, Week 2, Week 3, Week 4"
                className="w-full text-xs bg-[#101112] border border-[#2B2E31] focus:border-[#C5A46D] px-3 py-2 text-[#E8E5DE] outline-none resize-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                Rows / Items (comma-separated)
              </label>
              <textarea
                value={setupSubjectsInput}
                onChange={(e) => setSetupSubjectsInput(e.target.value)}
                rows={2}
                placeholder="Velocity, Quality, Reliability"
                className="w-full text-xs bg-[#101112] border border-[#2B2E31] focus:border-[#C5A46D] px-3 py-2 text-[#E8E5DE] outline-none resize-none"
              />
            </div>

            <div className="flex items-center gap-6 md:col-span-2 pt-1">
              <label className="flex items-center gap-2 text-xs font-medium text-[#E8E5DE] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={setupShowBenchmark}
                  onChange={(e) => setSetupShowBenchmark(e.target.checked)}
                  className="w-4 h-4 accent-[#C5A46D]"
                />
                Enable Benchmark / Target
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-[#E8E5DE] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={setupShowGrades}
                  onChange={(e) => setSetupShowGrades(e.target.checked)}
                  className="w-4 h-4 accent-[#C5A46D]"
                />
                Show Grade Tiers (A–F)
              </label>
            </div>
          </div>

          <button
            onClick={handleInitialize}
            className="w-full py-2.5 bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <TrendingUp className="w-4 h-4" /> Initialize Progress Grid
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 h-full flex flex-col bg-[#101112] text-[#E8E5DE] overflow-hidden select-none">
      {/* Sub-Header Tabs */}
      <div className="px-6 py-2.5 bg-[#151618] border-b border-[#2B2E31] flex items-center justify-between shrink-0 flex-wrap gap-2">
        <div className="flex border border-[#2B2E31] bg-[#101112]">
          {[
            { id: 'charts', label: 'Charts', icon: TrendingUp },
            { id: 'data', label: 'Data Grid', icon: BookOpen },
            { id: 'report', label: 'Analytics Report', icon: Sparkles },
          ].map((tab, idx) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                  idx > 0 ? 'border-l border-[#2B2E31]' : ''
                } ${active ? 'bg-[#C5A46D] text-[#101112] font-semibold' : 'text-[#A3A3A3] hover:text-[#E8E5DE]'}`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab !== 'report' && (
          <button
            onClick={() => {
              setActiveTab('report');
              handleGenerateReport();
            }}
            className="px-3.5 py-1.5 border border-[#C5A46D] bg-[#C5A46D]/10 hover:bg-[#C5A46D] text-[#C5A46D] hover:text-[#101112] text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Analyze Metrics
          </button>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-6 py-6 select-text">
        {activeTab === 'charts' && (
          <div className="space-y-6 max-w-4xl mx-auto">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <h3 className="font-semibold text-base text-[#E8E5DE]">{rowLabel} Overview</h3>
              <div className="border border-[#2B2E31] bg-[#151618] flex select-none">
                {[
                  { id: 'line', label: 'Line', icon: TrendingUp },
                  { id: 'bar', label: 'Bar', icon: BarChart2 },
                  { id: 'radar', label: 'Radar', icon: PieChart },
                ].map((cOpt, idx) => {
                  const Icon = cOpt.icon;
                  const selected = activeChartType === cOpt.id;
                  return (
                    <button
                      key={cOpt.id}
                      onClick={() => setActiveChartType(cOpt.id as any)}
                      className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                        idx > 0 ? 'border-l border-[#2B2E31]' : ''
                      } ${selected ? 'bg-[#C5A46D] text-[#101112] font-semibold' : 'text-[#A3A3A3] hover:text-[#E8E5DE]'}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {cOpt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-[#1C1E20] border border-[#2B2E31] p-6 flex flex-col items-center">
              {activeChartType === 'line' && renderLineChart()}
              {activeChartType === 'bar' && renderBarChart()}
              {activeChartType === 'radar' && renderRadarChart()}

              {activeChartType !== 'radar' && (
                <div className="flex flex-wrap gap-4 justify-center mt-4 select-none">
                  {activeChartType === 'line' ? (
                    data.subjects.map((s, idx) => (
                      <div key={`legend-${s.name}`} className="flex items-center gap-1.5 text-[11px] font-mono text-[#A3A3A3]">
                        <span className="w-2.5 h-2.5" style={{ backgroundColor: PALETTE[idx % PALETTE.length] }} />
                        {s.name}
                      </div>
                    ))
                  ) : (
                    <>
                      <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#A3A3A3]">
                        <span className="w-2.5 h-2.5 bg-[#C5A46D]" />
                        Latest {rowLabel}
                      </div>
                      {showBenchmark && (
                        <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#A3A3A3]">
                          <span className="w-2.5 h-2.5 bg-[#3A3E42]" />
                          {benchmarkLabel}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {data.subjects
                .map((s) => {
                  const latest = s.marks[s.marks.length - 1] ?? 0;
                  const prev = s.marks[s.marks.length - 2] ?? latest;
                  const diff = latest - prev;
                  const isUp = diff > 0;
                  return (
                    <div key={`stat-${s.name}`} className="bg-[#1C1E20] border border-[#2B2E31] p-4 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider">{s.name}</p>
                        <p className="text-xl font-mono font-semibold text-[#E8E5DE] mt-1">{formatValue(latest)}</p>
                      </div>
                      {s.marks.length > 1 && (
                        <span
                          className={`text-xs font-mono font-semibold px-2 py-0.5 border ${
                            diff === 0
                              ? 'border-[#2B2E31] text-[#A3A3A3]'
                              : isUp
                                ? 'border-[#C5A46D] bg-[#C5A46D]/10 text-[#C5A46D]'
                                : 'border-[#3A3E42] bg-[#101112] text-[#A3A3A3]'
                          }`}
                        >
                          {diff === 0 ? '=' : isUp ? `+${diff}` : diff}
                          {diff !== 0 ? unit : ''}
                        </span>
                      )}
                    </div>
                  );
                })
                .slice(0, 3)}
            </div>
          </div>
        )}

        {activeTab === 'data' && (
          <div className="space-y-5 max-w-4xl mx-auto">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h3 className="font-semibold text-base text-[#E8E5DE]">{rowLabel} Data Grid</h3>
                <p className="text-xs text-[#A3A3A3] mt-0.5">
                  Edit values, targets, {rowLabel.toLowerCase()}s, and {columnLabel.toLowerCase()}s.
                </p>
              </div>
              <div className="flex gap-2 select-none">
                <button
                  onClick={() => setShowSettings(!showSettings)}
                  className={`px-3 py-1.5 border text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                    showSettings
                      ? 'bg-[#C5A46D] text-[#101112] border-[#C5A46D] font-semibold'
                      : 'bg-[#1C1E20] border-[#2B2E31] text-[#E8E5DE] hover:border-[#C5A46D]'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" /> Configure
                </button>
                <button
                  onClick={addSubject}
                  className="px-3 py-1.5 bg-[#1C1E20] border border-[#2B2E31] hover:border-[#C5A46D] text-xs font-medium text-[#E8E5DE] cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5 text-[#C5A46D]" /> {rowLabel}
                </button>
                <button
                  onClick={addMilestone}
                  className="px-3 py-1.5 bg-[#1C1E20] border border-[#2B2E31] hover:border-[#C5A46D] text-xs font-medium text-[#E8E5DE] cursor-pointer flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5 text-[#C5A46D]" /> {columnLabel}
                </button>
              </div>
            </div>

            {showSettings && (
              <div className="p-4 bg-[#1C1E20] border border-[#2B2E31] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1">
                    Row Label
                  </label>
                  <input
                    type="text"
                    value={rowLabel}
                    onChange={(e) => saveData({ ...data, rowLabel: e.target.value })}
                    className="w-full text-xs bg-[#101112] border border-[#2B2E31] focus:border-[#C5A46D] px-3 py-2 text-[#E8E5DE] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1">
                    Column Label
                  </label>
                  <input
                    type="text"
                    value={columnLabel}
                    onChange={(e) => saveData({ ...data, columnLabel: e.target.value })}
                    className="w-full text-xs bg-[#101112] border border-[#2B2E31] focus:border-[#C5A46D] px-3 py-2 text-[#E8E5DE] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1">
                    Benchmark Label
                  </label>
                  <input
                    type="text"
                    value={benchmarkLabel}
                    onChange={(e) => saveData({ ...data, benchmarkLabel: e.target.value })}
                    className="w-full text-xs bg-[#101112] border border-[#2B2E31] focus:border-[#C5A46D] px-3 py-2 text-[#E8E5DE] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1">
                    Unit
                  </label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => saveData({ ...data, unit: e.target.value })}
                    className="w-full text-xs bg-[#101112] border border-[#2B2E31] focus:border-[#C5A46D] px-3 py-2 text-[#E8E5DE] outline-none"
                  />
                </div>
                <div className="flex items-center gap-6 pt-4 sm:col-span-2">
                  <label className="flex items-center gap-2 text-xs font-medium text-[#E8E5DE] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showBenchmark}
                      onChange={(e) => saveData({ ...data, showBenchmark: e.target.checked })}
                      className="w-4 h-4 accent-[#C5A46D]"
                    />
                    Show Benchmark
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-[#E8E5DE] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showGrades}
                      onChange={(e) => saveData({ ...data, showGrades: e.target.checked })}
                      className="w-4 h-4 accent-[#C5A46D]"
                    />
                    Show Grade Tiers (A–F)
                  </label>
                </div>
              </div>
            )}

            <div className="bg-[#1C1E20] border border-[#2B2E31] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="bg-[#151618] border-b border-[#2B2E31]">
                      <th className="p-3 font-semibold text-[#A3A3A3] w-48 uppercase text-[10px] tracking-wider">
                        {rowLabel}
                      </th>
                      {data.milestones.map((m, mIdx) => (
                        <th key={`th-${mIdx}`} className="p-3 font-semibold text-[#A3A3A3] text-center w-28 relative group">
                          <input
                            type="text"
                            value={m}
                            onChange={(e) => handleMilestoneNameChange(mIdx, e.target.value)}
                            className="w-full text-center bg-transparent border border-transparent focus:border-[#C5A46D] outline-none font-semibold text-[#E8E5DE] px-1 py-0.5"
                          />
                          <button
                            onClick={() => removeMilestone(mIdx)}
                            className="absolute top-1 right-1 text-[#A3A3A3] hover:text-[#C5A46D] opacity-0 group-hover:opacity-100 transition-opacity p-0.5 cursor-pointer"
                            title={`Delete ${columnLabel}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </th>
                      ))}
                      {showBenchmark && (
                        <th className="p-3 font-semibold text-[#C5A46D] text-center w-32 uppercase text-[10px] tracking-wider">
                          {benchmarkLabel}
                        </th>
                      )}
                      <th className="p-3 w-12" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B2E31]">
                    {data.subjects.map((s, subjIdx) => {
                      const latestMark = s.marks[s.marks.length - 1] ?? 0;
                      let letterGrade = 'F';
                      if (latestMark >= 90) letterGrade = 'A';
                      else if (latestMark >= 80) letterGrade = 'B';
                      else if (latestMark >= 70) letterGrade = 'C';
                      else if (latestMark >= 60) letterGrade = 'D';

                      const progressPercent = Math.min(100, Math.max(0, (latestMark / scaleMax) * 100));

                      return (
                        <tr key={`tr-${subjIdx}`} className="hover:bg-[#232629]/40">
                          <td className="p-3 font-medium text-[#E8E5DE]">
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={s.name}
                                onChange={(e) => handleSubjectNameChange(subjIdx, e.target.value)}
                                className="flex-1 bg-transparent border border-transparent focus:border-[#C5A46D] outline-none font-medium text-[#E8E5DE] px-1 py-0.5"
                              />
                              {showGrades && (
                                <span className="px-1.5 py-0.5 border border-[#C5A46D]/40 bg-[#C5A46D]/10 text-[#C5A46D] text-[10px] font-mono font-semibold shrink-0">
                                  {letterGrade}
                                </span>
                              )}
                            </div>
                            <div className="w-full bg-[#101112] h-1 mt-2 overflow-hidden">
                              <div className="h-full bg-[#C5A46D]" style={{ width: `${progressPercent}%` }} />
                            </div>
                          </td>
                          {s.marks.map((mark, mIdx) => (
                            <td key={`td-${subjIdx}-${mIdx}`} className="p-3 text-center">
                              <input
                                type="number"
                                value={mark}
                                onChange={(e) => handleMarkChange(subjIdx, mIdx, e.target.value)}
                                className="w-16 text-center bg-[#101112] border border-[#2B2E31] focus:border-[#C5A46D] px-1.5 py-1 text-xs font-mono text-[#E8E5DE] outline-none"
                              />
                            </td>
                          ))}
                          {showBenchmark && (
                            <td className="p-3 text-center">
                              <input
                                type="number"
                                value={s.classAverage}
                                onChange={(e) => handleAverageChange(subjIdx, e.target.value)}
                                className="w-16 text-center bg-[#101112] border border-[#2B2E31] focus:border-[#C5A46D] px-1.5 py-1 text-xs font-mono text-[#C5A46D] font-semibold outline-none"
                              />
                            </td>
                          )}
                          <td className="p-3 text-center">
                            <button
                              onClick={() => removeSubject(subjIdx)}
                              className="p-1 text-[#A3A3A3] hover:text-[#C5A46D] cursor-pointer"
                              title={`Delete ${rowLabel}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}

                    {data.subjects.length > 0 && (
                      <tr className="bg-[#151618] font-semibold">
                        <td className="p-3 text-[#E8E5DE] text-[11px] uppercase tracking-wider">
                          {columnLabel} Average
                        </td>
                        {data.milestones.map((_, mIdx) => {
                          const validMarks = data.subjects
                            .map((s) => s.marks[mIdx])
                            .filter((val) => val !== undefined && !isNaN(val));
                          const average =
                            validMarks.length > 0
                              ? Math.round(validMarks.reduce((a, b) => a + b, 0) / validMarks.length)
                              : 0;
                          return (
                            <td key={`avg-${mIdx}`} className="p-3 text-center font-mono text-[#E8E5DE]">
                              {formatValue(average)}
                            </td>
                          );
                        })}
                        {showBenchmark && (
                          <td className="p-3 text-center font-mono text-[#C5A46D]">
                            {formatValue(
                              Math.round(
                                data.subjects.reduce((sum, s) => sum + s.classAverage, 0) / data.subjects.length
                              )
                            )}
                          </td>
                        )}
                        <td className="p-3" />
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'report' && (
          <div className="space-y-5 max-w-3xl mx-auto">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h3 className="font-semibold text-base text-[#E8E5DE]">Performance Insight Report</h3>
                <p className="text-xs text-[#A3A3A3] mt-0.5">
                  Diagnostic analytics, trend evaluation, and period projections.
                </p>
              </div>
              <div className="flex gap-2 select-none">
                {data.aiReport && (
                  <button
                    onClick={() => {
                      if (editingReport) {
                        saveData({ ...data, aiReport: tempReport });
                        setEditingReport(false);
                      } else {
                        setTempReport(data.aiReport);
                        setEditingReport(true);
                      }
                    }}
                    className="px-3.5 py-1.5 bg-[#1C1E20] border border-[#2B2E31] hover:border-[#C5A46D] text-xs font-medium text-[#E8E5DE] transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    {editingReport ? (
                      <>
                        <Save className="w-3.5 h-3.5 text-[#C5A46D]" /> Save
                      </>
                    ) : (
                      'Edit Report'
                    )}
                  </button>
                )}
                <button
                  onClick={handleGenerateReport}
                  disabled={reportLoading}
                  className="px-3.5 py-1.5 bg-[#C5A46D] hover:bg-[#D4B684] disabled:opacity-50 text-[#101112] text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  {reportLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  {data.aiReport ? 'Re-Analyze' : 'Generate Report'}
                </button>
              </div>
            </div>

            <div className="bg-[#1C1E20] border border-[#2B2E31] p-6 min-h-[300px]">
              {reportLoading ? (
                <div className="flex flex-col items-center justify-center py-20 space-y-3">
                  <RefreshCw className="w-6 h-6 text-[#C5A46D] animate-spin" />
                  <p className="text-xs text-[#A3A3A3]">Evaluating trends and computing projections...</p>
                </div>
              ) : editingReport ? (
                <textarea
                  value={tempReport}
                  onChange={(e) => setTempReport(e.target.value)}
                  className="w-full min-h-[400px] text-xs font-mono p-4 border border-[#2B2E31] bg-[#101112] outline-none focus:border-[#C5A46D] text-[#E8E5DE]"
                />
              ) : data.aiReport ? (
                <div className="max-w-none text-sm leading-relaxed text-[#E8E5DE]">
                  {data.aiReport.split('\n').map((line, idx) => {
                    if (line.startsWith('# ')) {
                      return (
                        <h1 key={idx} className="text-xl font-semibold border-b border-[#2B2E31] pb-2 mb-4 mt-4 text-[#E8E5DE]">
                          {line.slice(2)}
                        </h1>
                      );
                    }
                    if (line.startsWith('## ')) {
                      return (
                        <h2 key={idx} className="text-sm font-semibold uppercase tracking-wider mb-2.5 mt-6 text-[#C5A46D]">
                          {line.slice(3)}
                        </h2>
                      );
                    }
                    if (line.startsWith('### ')) {
                      return (
                        <h3 key={idx} className="text-sm font-semibold mb-2 mt-4 text-[#E8E5DE]">
                          {line.slice(4)}
                        </h3>
                      );
                    }
                    if (line.startsWith('* ') || line.startsWith('- ')) {
                      const cleanLine = line.slice(2);
                      const parts = cleanLine.split('**');
                      return (
                        <li key={idx} className="ml-4 list-disc mb-1.5 text-xs text-[#E8E5DE]">
                          {parts.map((p, pIdx) =>
                            pIdx % 2 === 1 ? (
                              <strong key={pIdx} className="font-semibold text-[#C5A46D]">
                                {p}
                              </strong>
                            ) : (
                              p
                            )
                          )}
                        </li>
                      );
                    }
                    if (line.startsWith('|')) {
                      const cells = line
                        .split('|')
                        .map((c) => c.trim())
                        .filter((c) => c !== '');
                      if (cells.some((c) => c.includes('---'))) return null;
                      const isHeader = idx === 0 || data.aiReport.split('\n')[idx - 1]?.startsWith('#') || idx < 4;
                      return (
                        <div
                          key={idx}
                          className={`grid grid-cols-4 gap-2 py-2 px-3 border-b border-[#2B2E31] text-xs ${
                            isHeader ? 'font-semibold bg-[#151618] text-[#C5A46D]' : 'text-[#E8E5DE]'
                          }`}
                        >
                          {cells.map((c, cIdx) => (
                            <span key={cIdx} className="truncate">
                              {c}
                            </span>
                          ))}
                        </div>
                      );
                    }
                    if (line.trim() === '') return <div key={idx} className="h-2" />;

                    const parts = line.split('**');
                    return (
                      <p key={idx} className="mb-2 text-xs text-[#E8E5DE]">
                        {parts.map((p, pIdx) =>
                          pIdx % 2 === 1 ? (
                            <strong key={pIdx} className="font-semibold text-[#C5A46D]">
                              {p}
                            </strong>
                          ) : (
                            p
                          )
                        )}
                      </p>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 select-none">
                  <Sparkles className="w-8 h-8 text-[#C5A46D]/50" />
                  <div>
                    <p className="text-sm font-semibold text-[#E8E5DE]">No Report Generated</p>
                    <p className="text-xs text-[#A3A3A3] mt-1 max-w-sm">
                      Run diagnostics to evaluate metric trajectories and project upcoming intervals.
                    </p>
                  </div>
                  <button
                    onClick={handleGenerateReport}
                    className="px-4 py-2 bg-[#C5A46D] text-[#101112] hover:bg-[#D4B684] text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Analyze Now
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
