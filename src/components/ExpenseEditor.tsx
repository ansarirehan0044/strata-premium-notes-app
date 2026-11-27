import React, { useState, useEffect, useRef, useCallback } from 'react';
import { type Note, type Category } from '../types';
import {
  TrendingUp,
  Plus,
  Trash2,
  PieChart,
  BarChart2,
  DollarSign,
  Calendar,
  Edit,
  Check,
  X,
  Sparkles,
  Brain,
  ArrowDownRight,
  ArrowUpRight,
} from 'lucide-react';
import { generateText, type AIConfig } from '../utils/aiService';

interface Transaction {
  id: string;
  date: string;
  category: string;
  amount: number;
  type: 'expense' | 'income';
}

interface ExpenseData {
  transactions: Transaction[];
  categories?: string[];
  aiReport?: string;
}

interface ExpenseEditorProps {
  note: Note;
  onUpdateNote: (note: Note) => void;
  darkMode: boolean;
  categories: Category[];
}

const DEFAULT_CATEGORIES = ['Salary', 'Rent', 'Food', 'Entertainment'];
const PALETTE = ['#C5A46D', '#E8E5DE', '#A88954', '#A3A3A3', '#D4B684', '#6E7175', '#8C734B', '#4A4D52'];

export const ExpenseEditor: React.FC<ExpenseEditorProps> = ({ note, onUpdateNote }) => {
  const parsedData = (() => {
    try {
      const parsed = JSON.parse(note.content) as ExpenseData;
      return {
        transactions: parsed.transactions || [],
        categories: parsed.categories || DEFAULT_CATEGORIES,
        aiReport: parsed.aiReport || '',
      };
    } catch {
      return { transactions: [], categories: DEFAULT_CATEGORIES, aiReport: '' };
    }
  })();

  const [transactions, setTransactions] = useState<Transaction[]>(parsedData.transactions);
  const [customCategories, setCustomCategories] = useState<string[]>(parsedData.categories);
  const [aiReport, setAiReport] = useState<string>(parsedData.aiReport);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'transactions' | 'report'>('dashboard');

  const [dateMode, setDateMode] = useState<'exact' | 'month'>('exact');
  const [newDate, setNewDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [newMonth, setNewMonth] = useState<string>(new Date().toISOString().substring(0, 7));
  const [newCategory, setNewCategory] = useState<string>(parsedData.categories[0] || 'Food');
  const [newAmount, setNewAmount] = useState<string>('');
  const [newType, setNewType] = useState<'expense' | 'income'>('expense');

  const [showCategoryManager, setShowCategoryManager] = useState<boolean>(false);
  const [newCatInput, setNewCatInput] = useState<string>('');
  const [editingCatIndex, setEditingCatIndex] = useState<number | null>(null);
  const [editingCatValue, setEditingCatValue] = useState<string>('');

  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState<string>('');
  const [editCategory, setEditCategory] = useState<string>('');
  const [editAmount, setEditAmount] = useState<string>('');
  const [editType, setEditType] = useState<'expense' | 'income'>('expense');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const expenseCategories = customCategories;

  const formatMonthLabel = (yyyyMm: string) => {
    try {
      const [year, month] = yyyyMm.split('-');
      const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1);
      return date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
    } catch {
      return yyyyMm;
    }
  };

  const lastSavedContentRef = useRef(note.content);
  const prevNoteIdRef = useRef(note.id);
  useEffect(() => {
    const isNoteSwitch = prevNoteIdRef.current !== note.id;
    prevNoteIdRef.current = note.id;
    const isExternalChange = note.content !== lastSavedContentRef.current;

    if (isNoteSwitch || isExternalChange) {
      try {
        const parsed = JSON.parse(note.content) as ExpenseData;
        const txsList = parsed.transactions || [];
        const catsList = parsed.categories || DEFAULT_CATEGORIES;
        const rptStr = parsed.aiReport || '';

        setTransactions(txsList);
        setCustomCategories(catsList);
        setAiReport(rptStr);
        lastSavedContentRef.current = note.content;

        if (isNoteSwitch) {
          setNewAmount('');
          setDateMode('exact');
          setNewDate(new Date().toISOString().split('T')[0]);
          setNewMonth(new Date().toISOString().substring(0, 7));
          setNewCategory(catsList[0] || 'Food');
          setNewType('expense');
          setEditingId(null);
          setActiveTab('dashboard');
          setShowCategoryManager(false);
          setNewCatInput('');
          setEditingCatIndex(null);
        }
      } catch {
        // ignore
      }
    }
  }, [note.content, note.id]);

  const commitSave = useCallback(
    (txList: Transaction[], reportStr: string, catsList?: string[]) => {
      const activeCats = catsList || customCategories;
      const updatedContent = JSON.stringify({
        transactions: txList,
        aiReport: reportStr,
        categories: activeCats,
      });
      lastSavedContentRef.current = updatedContent;
      onUpdateNote({
        ...note,
        content: updatedContent,
        updatedAt: new Date().toISOString(),
      });
    },
    [note, onUpdateNote, customCategories]
  );

  const addCustomCategory = () => {
    const trimmed = newCatInput.trim();
    if (!trimmed) return;
    if (customCategories.includes(trimmed)) {
      alert('Category already exists.');
      return;
    }
    const updatedCats = [...customCategories, trimmed];
    setCustomCategories(updatedCats);
    setNewCatInput('');
    commitSave(transactions, aiReport, updatedCats);
  };

  const deleteCustomCategory = (catName: string) => {
    if (customCategories.length <= 1) {
      alert('You must keep at least one category.');
      return;
    }
    if (!window.confirm(`Delete category "${catName}"?`)) return;
    const updatedCats = customCategories.filter((c) => c !== catName);
    setCustomCategories(updatedCats);
    commitSave(transactions, aiReport, updatedCats);

    if (newCategory === catName) {
      setNewCategory(updatedCats[0]);
    }
  };

  const startEditCategory = (index: number, val: string) => {
    setEditingCatIndex(index);
    setEditingCatValue(val);
  };

  const saveEditCategory = (index: number) => {
    const trimmed = editingCatValue.trim();
    if (!trimmed) return;
    const oldVal = customCategories[index];
    if (customCategories.includes(trimmed) && trimmed !== oldVal) {
      alert('Category already exists.');
      return;
    }
    const updatedCats = customCategories.map((c, i) => (i === index ? trimmed : c));
    setCustomCategories(updatedCats);
    setEditingCatIndex(null);

    const updatedTxs = transactions.map((t) => (t.category === oldVal ? { ...t, category: trimmed } : t));
    setTransactions(updatedTxs);
    commitSave(updatedTxs, aiReport, updatedCats);

    if (newCategory === oldVal) {
      setNewCategory(trimmed);
    }
  };

  const sortTransactions = (list: Transaction[]) => {
    return [...list].sort((a, b) => {
      if (!a.date && !b.date) return b.id.localeCompare(a.id);
      if (!a.date) return 1;
      if (!b.date) return -1;
      return b.date.localeCompare(a.date);
    });
  };

  const addTransaction = () => {
    if (!newAmount || parseFloat(newAmount) <= 0) return;
    const amountVal = Math.round(parseFloat(newAmount) * 100) / 100;
    const newTx: Transaction = {
      id: `tx-${Math.random().toString(36).substr(2, 9)}`,
      date:
        dateMode === 'exact'
          ? newDate || new Date().toISOString().split('T')[0]
          : newMonth || new Date().toISOString().substring(0, 7),
      category: newCategory || 'Other',
      amount: amountVal,
      type: newType,
    };
    const updated = sortTransactions([...transactions, newTx]);
    setTransactions(updated);
    commitSave(updated, aiReport, customCategories);
    setNewAmount('');
  };

  const deleteTransaction = (id: string) => {
    const updated = transactions.filter((t) => t.id !== id);
    setTransactions(updated);
    commitSave(updated, aiReport, customCategories);
  };

  const startInlineEdit = (tx: Transaction) => {
    setEditingId(tx.id);
    setEditDate(tx.date);
    setEditCategory(tx.category);
    setEditAmount(tx.amount.toString());
    setEditType(tx.type);
  };

  const saveInlineEdit = (id: string) => {
    if (!editAmount || parseFloat(editAmount) <= 0) return;
    const updated = sortTransactions(
      transactions.map((t) => {
        if (t.id === id) {
          return {
            ...t,
            date: editDate,
            category: editCategory || 'Other',
            amount: Math.round(parseFloat(editAmount) * 100) / 100,
            type: editType,
          };
        }
        return t;
      })
    );

    setTransactions(updated);
    setEditingId(null);
    commitSave(updated, aiReport, customCategories);
  };

  const filteredTxs = transactions.filter((t) => {
    const matchType = typeFilter === 'all' || t.type === typeFilter;
    const matchCat = categoryFilter === 'all' || t.category === categoryFilter;
    return matchType && matchCat;
  });

  const totalIncome = transactions.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = transactions.filter((t) => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
  const netSavings = totalIncome - totalExpense;

  const expenseTransactions = transactions.filter((t) => t.type === 'expense');
  const todayStr = new Date().toISOString().split('T')[0];
  const todaySpend = expenseTransactions.filter((t) => t.date === todayStr).reduce((sum, t) => sum + t.amount, 0);
  const uniqueExpenseDays = Array.from(new Set(expenseTransactions.map((t) => t.date).filter((d) => d !== '')));
  const averageDailySpend = uniqueExpenseDays.length > 0 ? totalExpense / uniqueExpenseDays.length : 0;

  const renderCategoryPieChart = () => {
    const categoryExpenses: Record<string, number> = {};
    transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        categoryExpenses[t.category] = (categoryExpenses[t.category] || 0) + t.amount;
      });

    const chartData = Object.entries(categoryExpenses)
      .map(([category, amount]) => ({ label: category, value: amount }))
      .sort((a, b) => b.value - a.value);

    const grandTotal = chartData.reduce((sum, d) => sum + d.value, 0) || 1;
    const cx = 90;
    const cy = 90;
    const radius = 65;

    if (chartData.length === 0) {
      return <div className="text-center text-xs text-[#6E7175] py-10">No expenses logged to display distribution.</div>;
    }

    let startAngle = 0;
    const slices = chartData.map((d, idx) => {
      const angle = (d.value / grandTotal) * 360;
      const endAngle = startAngle + angle;
      const color = PALETTE[idx % PALETTE.length];

      const radStart = ((startAngle - 90) * Math.PI) / 180;
      const radEnd = ((endAngle - 90) * Math.PI) / 180;
      const x1 = cx + radius * Math.cos(radStart);
      const y1 = cy + radius * Math.sin(radStart);
      const x2 = cx + radius * Math.cos(radEnd);
      const y2 = cy + radius * Math.sin(radEnd);

      const largeArcFlag = angle > 180 ? 1 : 0;
      const pathData = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
      startAngle = endAngle;

      return (
        <g key={`slice-${idx}`}>
          <path d={pathData} fill={color} stroke="#101112" strokeWidth={1.5} className="cursor-pointer hover:opacity-85" />
          <title>
            {d.label}: ₹{d.value.toFixed(2)} ({Math.round((d.value / grandTotal) * 100)}%)
          </title>
        </g>
      );
    });

    return (
      <div className="flex items-center justify-between w-full">
        <svg width={180} height={180} className="overflow-visible select-none shrink-0">
          {slices}
        </svg>
        <div className="flex flex-col gap-1.5 max-h-[160px] overflow-y-auto pr-1 no-scrollbar flex-1 pl-4">
          {chartData.map((d, idx) => (
            <div key={`leg-${idx}`} className="flex items-center gap-2 text-[11px] text-[#A3A3A3]">
              <span className="w-2 h-2 shrink-0" style={{ backgroundColor: PALETTE[idx % PALETTE.length] }} />
              <span className="truncate max-w-[75px]" title={d.label}>
                {d.label}
              </span>
              <span className="ml-auto font-mono font-semibold text-[#E8E5DE]">₹{d.value.toFixed(0)}</span>
              <span className="text-[10px] font-mono text-[#6E7175]">
                ({Math.round((d.value / grandTotal) * 100)}%)
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderMonthlyTrendChart = () => {
    const dailyExpenses: Record<string, number> = {};
    transactions
      .filter((t) => t.type === 'expense' && t.date)
      .forEach((t) => {
        const dateKey = t.date.substring(5, 10);
        dailyExpenses[dateKey] = (dailyExpenses[dateKey] || 0) + t.amount;
      });

    const trendData = Object.entries(dailyExpenses)
      .map(([date, amount]) => ({ label: date, value: amount }))
      .sort((a, b) => a.label.localeCompare(b.label))
      .slice(-7);

    const width = 360;
    const height = 180;
    const padL = 35;
    const padB = 25;
    const padT = 15;
    const padR = 10;

    if (trendData.length === 0) {
      return <div className="text-center text-xs text-[#6E7175] py-10">No transactions logged to display trends.</div>;
    }

    const chartW = width - padL - padR;
    const chartH = height - padT - padB;
    const maxVal = Math.max(...trendData.map((d) => d.value), 50);
    const getY = (val: number) => padT + (1 - val / maxVal) * chartH;
    const getX = (idx: number) => padL + (idx * chartW) / trendData.length;
    const colW = Math.max(8, chartW / trendData.length - 10);

    return (
      <svg width={width} height={height} className="overflow-visible select-none">
        {[0.25, 0.5, 0.75, 1.0].map((ratio, i) => {
          const gridY = padT + (1 - ratio) * chartH;
          return <line key={`grid-${i}`} x1={padL} y1={gridY} x2={width - padR} y2={gridY} stroke="#2B2E31" strokeDasharray="3 3" />;
        })}
        <line x1={padL} y1={padT} x2={padL} y2={height - padB} stroke="#2B2E31" strokeWidth={1} />
        <line x1={padL} y1={height - padB} x2={width - padR} y2={height - padB} stroke="#2B2E31" strokeWidth={1} />
        {trendData.map((d, idx) => {
          const x = getX(idx) + 5;
          const y = getY(d.value);
          const h = Math.max(0, height - padB - y);
          return (
            <g key={`tbar-${idx}`} className="group/tbar">
              <rect x={x} y={y} width={colW} height={h} rx={0} fill="#C5A46D" className="hover:opacity-85" />
              <text
                x={x + colW / 2}
                y={Math.max(y - 3, 10)}
                textAnchor="middle"
                className="text-[9px] font-mono font-semibold fill-[#E8E5DE] opacity-0 group-hover/tbar:opacity-100 transition-opacity"
              >
                ₹{d.value.toFixed(0)}
              </text>
              <text x={x + colW / 2} y={height - padB + 12} textAnchor="middle" className="text-[9px] font-mono fill-[#A3A3A3]">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  const generateLocalReport = () => {
    const categoryExpenses: Record<string, number> = {};
    transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        categoryExpenses[t.category] = (categoryExpenses[t.category] || 0) + t.amount;
      });

    const topSpendingCategory = Object.entries(categoryExpenses).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
    const topSpendingAmt = Object.entries(categoryExpenses).sort((a, b) => b[1] - a[1])[0]?.[1] || 0;

    const dailyExpenses: Record<string, number> = {};
    transactions
      .filter((t) => t.type === 'expense' && t.date)
      .forEach((t) => {
        dailyExpenses[t.date] = (dailyExpenses[t.date] || 0) + t.amount;
      });

    const sortedDates = Object.entries(dailyExpenses).sort((a, b) => a[0].localeCompare(b[0]));

    let trendMsg = 'Flat spending trajectory.';
    let projectedExpenseMsg = '';
    if (sortedDates.length >= 2) {
      const xValues = sortedDates.map((_, idx) => idx);
      const yValues = sortedDates.map((d) => d[1]);
      const n = xValues.length;
      const sumX = xValues.reduce((a, b) => a + b, 0);
      const sumY = yValues.reduce((a, b) => a + b, 0);
      const sumXY = xValues.reduce((sum, x, idx) => sum + x * yValues[idx], 0);
      const sumXX = xValues.reduce((sum, x) => sum + x * x, 0);
      const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX || 1);

      if (slope > 1.5) {
        trendMsg = `Upward spending trajectory (+₹${slope.toFixed(2)} avg daily increase).`;
      } else if (slope < -1.5) {
        trendMsg = `Downward spending trajectory (-₹${Math.abs(slope).toFixed(2)} avg daily decrease).`;
      } else {
        trendMsg = 'Stable spending trajectory.';
      }

      const projectedNextDay = slope * n + sumY / n;
      projectedExpenseMsg = `Projected next-day expense: **₹${Math.max(0, projectedNextDay).toFixed(2)}**.`;
    }

    const expenseRatio = totalIncome > 0 ? (totalExpense / totalIncome) * 100 : 0;
    let warningAlert = '';
    if (expenseRatio > 85) {
      warningAlert = `CRITICAL: Expenses represent ${expenseRatio.toFixed(1)}% of total income.`;
    } else if (expenseRatio > 70) {
      warningAlert = `NOTICE: Expenses represent ${expenseRatio.toFixed(1)}% of total income.`;
    } else {
      warningAlert = `HEALTHY: Savings represent ${(100 - expenseRatio).toFixed(1)}% of income.`;
    }

    const reportContent = `# Financial Diagnostics Report
Generated on ${new Date().toLocaleDateString()}

## Summary of Balances
* Total Recorded Income: ₹${totalIncome.toFixed(2)}
* Total Recorded Expenses: ₹${totalExpense.toFixed(2)}
* Net Monthly Savings: ₹${netSavings.toFixed(2)}

## Budget Health
${warningAlert}

## Key Spend Categories
* Top Spending Category: ${topSpendingCategory} (₹${topSpendingAmt.toFixed(2)})
* Share of total expenses: ${totalExpense > 0 ? Math.round((topSpendingAmt / totalExpense) * 100) : 0}%

## Spend Trajectory Forecast
* Spend Slope Trend: ${trendMsg}
* ${projectedExpenseMsg}

## Recommendations
1. Trim 10% on ${topSpendingCategory} to recover ₹${(topSpendingAmt * 0.1).toFixed(2)}.
2. Allocate a fixed reserve from your ₹${netSavings.toFixed(2)} net balance.
3. Review recurring category totals weekly.`;

    setAiReport(reportContent);
    commitSave(transactions, reportContent);
    return reportContent;
  };

  const runDiagnostics = async () => {
    setLoading(true);
    setError(null);

    if (transactions.length === 0) {
      setError('Please log transactions before running diagnostics.');
      setLoading(false);
      return;
    }

    const apiProvider = localStorage.getItem('aura_ai_provider') || 'gemini';
    const apiKey = localStorage.getItem('aura_gemini_api_key') || '';

    try {
      if (apiProvider === 'gemini' && apiKey.trim() !== '') {
        const prompt = `Analyze my expense data and output a short, precise financial diagnostics report in markdown.
Current financial transaction data JSON:
${JSON.stringify({ transactions }, null, 2)}

Sections:
# Financial Diagnostics Report
## Summary of Balances
## Budget Health
## Key Spend Categories
## Spend Trajectory Forecast
## Recommendations`;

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
            'You are a professional financial data analyst. Output a concise, structured markdown diagnostics report.',
        });

        setAiReport(aiOutput);
        commitSave(transactions, aiOutput);
      } else {
        generateLocalReport();
      }
    } catch (e: any) {
      console.error(e);
      const localOutput = generateLocalReport();
      setAiReport(`${localOutput}\n\n*Note: AI generation failed (${e.message}). Reverted to local calculations.*`);
      commitSave(transactions, `${localOutput}\n\n*Note: AI generation failed (${e.message}). Reverted to local calculations.*`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 h-full flex flex-col bg-[#101112] text-[#E8E5DE] relative overflow-hidden">
      {/* Subheader Tabs */}
      <div className="px-6 py-2.5 bg-[#151618] border-b border-[#2B2E31] flex items-center justify-between shrink-0 select-none flex-wrap gap-2">
        <div className="flex border border-[#2B2E31] bg-[#101112]">
          {[
            { id: 'dashboard', label: 'Overview', icon: TrendingUp },
            { id: 'transactions', label: 'Transactions', icon: DollarSign },
            { id: 'report', label: 'Advisor Report', icon: Sparkles },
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
              runDiagnostics();
            }}
            disabled={loading}
            className="px-3.5 py-1.5 border border-[#C5A46D] bg-[#C5A46D]/10 hover:bg-[#C5A46D] text-[#C5A46D] hover:text-[#101112] disabled:opacity-50 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Brain className="w-3.5 h-3.5" />
            {loading ? 'Analyzing...' : 'Analyze Expenses'}
          </button>
        )}
      </div>

      {/* Tab Views */}
      <div className="flex-1 overflow-y-auto p-6 relative">
        {activeTab === 'dashboard' && (
          <div className="space-y-6 max-w-5xl mx-auto">
            {/* Summary Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 select-none">
              <div className="bg-[#1C1E20] border border-[#2B2E31] p-4 flex items-center gap-4">
                <div className="w-10 h-10 border border-[#C5A46D]/40 bg-[#101112] flex items-center justify-center text-[#C5A46D] shrink-0">
                  <ArrowUpRight className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider">Total Income</h5>
                  <p className="text-xl font-mono font-semibold text-[#E8E5DE] mt-0.5">₹{totalIncome.toFixed(2)}</p>
                </div>
              </div>

              <div className="bg-[#1C1E20] border border-[#2B2E31] p-4 flex items-center gap-4">
                <div className="w-10 h-10 border border-[#3A3E42] bg-[#101112] flex items-center justify-center text-[#E8E5DE] shrink-0">
                  <ArrowDownRight className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider">Total Expenses</h5>
                  <p className="text-xl font-mono font-semibold text-[#E8E5DE] mt-0.5">₹{totalExpense.toFixed(2)}</p>
                </div>
              </div>

              <div className="bg-[#1C1E20] border border-[#2B2E31] p-4 flex items-center gap-4">
                <div className="w-10 h-10 border border-[#2B2E31] bg-[#101112] flex items-center justify-center text-[#C5A46D] shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider">Daily Spend</h5>
                  <p className="text-xl font-mono font-semibold text-[#E8E5DE] mt-0.5">₹{todaySpend.toFixed(2)}</p>
                  <span className="text-[10px] font-mono text-[#6E7175]">Avg: ₹{averageDailySpend.toFixed(2)}/day</span>
                </div>
              </div>

              <div className="bg-[#1C1E20] border border-[#C5A46D]/40 p-4 flex items-center gap-4">
                <div className="w-10 h-10 bg-[#C5A46D] flex items-center justify-center text-[#101112] shrink-0">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider">Net Balance</h5>
                  <p className={`text-xl font-mono font-semibold mt-0.5 ${netSavings >= 0 ? 'text-[#C5A46D]' : 'text-[#E8E5DE]'}`}>
                    {netSavings >= 0 ? '' : '-'}₹{Math.abs(netSavings).toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#1C1E20] border border-[#2B2E31] p-5 flex flex-col items-center">
                <h4 className="font-semibold text-xs uppercase tracking-wider text-[#E8E5DE] w-full border-b border-[#2B2E31] pb-2.5 mb-4 flex items-center gap-1.5">
                  <PieChart className="w-3.5 h-3.5 text-[#C5A46D]" /> Expense Distribution
                </h4>
                {renderCategoryPieChart()}
              </div>

              <div className="bg-[#1C1E20] border border-[#2B2E31] p-5 flex flex-col items-center">
                <h4 className="font-semibold text-xs uppercase tracking-wider text-[#E8E5DE] w-full border-b border-[#2B2E31] pb-2.5 mb-4 flex items-center gap-1.5">
                  <BarChart2 className="w-3.5 h-3.5 text-[#C5A46D]" /> Recent Expense Trends
                </h4>
                {renderMonthlyTrendChart()}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'transactions' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
            {/* Quick Add Form */}
            <div className="bg-[#1C1E20] border border-[#2B2E31] p-5 flex flex-col h-fit">
              <h4 className="font-semibold text-xs uppercase tracking-wider text-[#E8E5DE] mb-4 pb-2 border-b border-[#2B2E31] flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-[#C5A46D]" /> Log Entry
              </h4>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider block mb-1.5">
                    Type
                  </label>
                  <div className="flex border border-[#2B2E31] bg-[#101112] select-none">
                    <button
                      onClick={() => setNewType('expense')}
                      className={`flex-1 py-2 text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                        newType === 'expense' ? 'bg-[#C5A46D] text-[#101112] font-semibold' : 'text-[#A3A3A3] hover:text-[#E8E5DE]'
                      }`}
                    >
                      <ArrowDownRight className="w-3.5 h-3.5" /> Expense
                    </button>
                    <button
                      onClick={() => setNewType('income')}
                      className={`flex-1 py-2 text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 border-l border-[#2B2E31] ${
                        newType === 'income' ? 'bg-[#C5A46D] text-[#101112] font-semibold' : 'text-[#A3A3A3] hover:text-[#E8E5DE]'
                      }`}
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" /> Income
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider block mb-1.5">
                    Amount (₹)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-xs font-mono text-[#A3A3A3]">₹</span>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="0.00"
                      value={newAmount}
                      onChange={(e) => setNewAmount(e.target.value)}
                      className="w-full pl-7 pr-3 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs font-mono text-[#E8E5DE] outline-none placeholder:text-[#6E7175]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5 select-none">
                    <label className="text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider">Category</label>
                    <button
                      type="button"
                      onClick={() => setShowCategoryManager(!showCategoryManager)}
                      className={`px-2 py-0.5 border text-[10px] font-medium cursor-pointer transition-colors ${
                        showCategoryManager
                          ? 'bg-[#C5A46D] text-[#101112] border-[#C5A46D]'
                          : 'border-[#2B2E31] text-[#A3A3A3] hover:text-[#E8E5DE]'
                      }`}
                    >
                      {showCategoryManager ? 'Done' : 'Manage'}
                    </button>
                  </div>

                  {showCategoryManager ? (
                    <div className="space-y-2 p-3 bg-[#101112] border border-[#2B2E31] mb-2 select-none">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          placeholder="New category..."
                          value={newCatInput}
                          onChange={(e) => setNewCatInput(e.target.value)}
                          className="flex-1 px-2.5 py-1.5 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#1C1E20] text-xs text-[#E8E5DE] outline-none"
                        />
                        <button
                          type="button"
                          onClick={addCustomCategory}
                          className="px-2.5 py-1.5 bg-[#C5A46D] text-[#101112] text-[10px] font-semibold uppercase cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                      <div className="space-y-1 max-h-[140px] overflow-y-auto pr-1 no-scrollbar">
                        {customCategories.map((c, idx) => {
                          const isEditing = editingCatIndex === idx;
                          return (
                            <div key={idx} className="flex items-center justify-between gap-1.5 py-1 border-b border-[#2B2E31] last:border-0">
                              {isEditing ? (
                                <input
                                  type="text"
                                  value={editingCatValue}
                                  onChange={(e) => setEditingCatValue(e.target.value)}
                                  className="flex-1 px-1.5 py-0.5 border border-[#C5A46D] bg-[#1C1E20] text-xs text-[#E8E5DE] outline-none"
                                  autoFocus
                                />
                              ) : (
                                <span className="text-xs text-[#E8E5DE]">{c}</span>
                              )}
                              <div className="flex items-center gap-2 text-[10px] font-medium">
                                {isEditing ? (
                                  <>
                                    <button type="button" onClick={() => saveEditCategory(idx)} className="text-[#C5A46D] cursor-pointer">
                                      Save
                                    </button>
                                    <button type="button" onClick={() => setEditingCatIndex(null)} className="text-[#A3A3A3] cursor-pointer">
                                      Cancel
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button type="button" onClick={() => startEditCategory(idx, c)} className="text-[#C5A46D] cursor-pointer">
                                      Rename
                                    </button>
                                    <button type="button" onClick={() => deleteCustomCategory(c)} className="text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer">
                                      Delete
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5 max-h-[140px] overflow-y-auto select-none no-scrollbar">
                      {customCategories.map((c) => {
                        const isSelected = newCategory === c;
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setNewCategory(c)}
                            className={`px-2.5 py-2 border text-xs font-medium transition-colors cursor-pointer truncate ${
                              isSelected
                                ? 'bg-[#C5A46D] text-[#101112] border-[#C5A46D] font-semibold'
                                : 'bg-[#101112] border-[#2B2E31] text-[#A3A3A3] hover:text-[#E8E5DE]'
                            }`}
                          >
                            {c}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-[10px] font-semibold text-[#A3A3A3] uppercase tracking-wider mb-1.5 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#C5A46D]" /> Date
                  </label>
                  <div className="flex border border-[#2B2E31] bg-[#101112] select-none mb-2">
                    {[
                      { id: 'exact', label: 'Exact Date' },
                      { id: 'month', label: 'Month Only' },
                    ].map((opt, idx) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDateMode(opt.id as any)}
                        className={`flex-1 py-1.5 text-[10px] font-medium transition-colors cursor-pointer ${
                          idx > 0 ? 'border-l border-[#2B2E31]' : ''
                        } ${dateMode === opt.id ? 'bg-[#C5A46D] text-[#101112] font-semibold' : 'text-[#A3A3A3] hover:text-[#E8E5DE]'}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {dateMode === 'exact' ? (
                    <input
                      type="date"
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full px-3 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs font-mono text-[#E8E5DE] outline-none cursor-pointer"
                    />
                  ) : (
                    <input
                      type="month"
                      value={newMonth}
                      onChange={(e) => setNewMonth(e.target.value)}
                      className="w-full px-3 py-2 border border-[#2B2E31] focus:border-[#C5A46D] bg-[#101112] text-xs font-mono text-[#E8E5DE] outline-none cursor-pointer"
                    />
                  )}
                </div>

                <button
                  onClick={addTransaction}
                  className="w-full py-2.5 bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Save Entry
                </button>
              </div>
            </div>

            {/* Right Column: Filters & Table */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-[#1C1E20] border border-[#2B2E31] p-4 flex items-center justify-between gap-4 flex-wrap select-none text-xs">
                <h5 className="font-semibold text-xs uppercase tracking-wider text-[#E8E5DE]">Transaction Ledger</h5>

                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-semibold text-[#A3A3A3] uppercase">Type:</span>
                    <select
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value as any)}
                      className="p-1.5 border border-[#2B2E31] bg-[#101112] text-xs text-[#E8E5DE] outline-none focus:border-[#C5A46D] cursor-pointer"
                    >
                      <option value="all">All</option>
                      <option value="expense">Expenses</option>
                      <option value="income">Income</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-semibold text-[#A3A3A3] uppercase">Category:</span>
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="p-1.5 border border-[#2B2E31] bg-[#101112] text-xs text-[#E8E5DE] outline-none focus:border-[#C5A46D] cursor-pointer"
                    >
                      <option value="all">All</option>
                      {expenseCategories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="bg-[#1C1E20] border border-[#2B2E31] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="bg-[#151618] border-b border-[#2B2E31]">
                        <th className="p-3 font-semibold text-[#A3A3A3] uppercase text-[10px] tracking-wider w-28">Date</th>
                        <th className="p-3 font-semibold text-[#A3A3A3] uppercase text-[10px] tracking-wider">Category</th>
                        <th className="p-3 font-semibold text-[#A3A3A3] uppercase text-[10px] tracking-wider text-right w-24">Amount</th>
                        <th className="p-3 font-semibold text-[#A3A3A3] uppercase text-[10px] tracking-wider text-center w-24">Type</th>
                        <th className="p-3 w-16" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2B2E31]">
                      {filteredTxs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-[#6E7175]">
                            No transactions match the selected filters.
                          </td>
                        </tr>
                      ) : (
                        filteredTxs.map((t) => {
                          const isEditing = editingId === t.id;
                          return (
                            <tr key={t.id} className="hover:bg-[#232629]/40 align-middle">
                              <td className="p-3 font-mono text-[11px]">
                                {isEditing ? (
                                  <input
                                    type={editDate.length === 7 ? 'month' : 'date'}
                                    value={editDate}
                                    onChange={(e) => setEditDate(e.target.value)}
                                    className="w-full p-1 border border-[#2B2E31] bg-[#101112] text-xs text-[#E8E5DE]"
                                  />
                                ) : (
                                  <span className="text-[#E8E5DE]">
                                    {t.date ? (t.date.length === 7 ? formatMonthLabel(t.date) : t.date) : '—'}
                                  </span>
                                )}
                              </td>

                              <td className="p-3">
                                {isEditing ? (
                                  <select
                                    value={editCategory}
                                    onChange={(e) => setEditCategory(e.target.value)}
                                    className="w-full p-1 border border-[#2B2E31] bg-[#101112] text-xs text-[#E8E5DE]"
                                  >
                                    {expenseCategories.map((c) => (
                                      <option key={c} value={c}>
                                        {c}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <span className="px-2 py-0.5 border border-[#2B2E31] bg-[#101112] text-[10px] font-medium text-[#A3A3A3]">
                                    {t.category}
                                  </span>
                                )}
                              </td>

                              <td className="p-3 text-right font-mono font-semibold text-[#E8E5DE]">
                                {isEditing ? (
                                  <input
                                    type="number"
                                    step="0.01"
                                    value={editAmount}
                                    onChange={(e) => setEditAmount(e.target.value)}
                                    className="w-full p-1 border border-[#2B2E31] bg-[#101112] text-xs text-[#E8E5DE] text-right font-mono"
                                  />
                                ) : (
                                  <span>₹{t.amount.toFixed(2)}</span>
                                )}
                              </td>

                              <td className="p-3 text-center">
                                {isEditing ? (
                                  <select
                                    value={editType}
                                    onChange={(e) => setEditType(e.target.value as any)}
                                    className="p-1 border border-[#2B2E31] bg-[#101112] text-[10px] font-semibold text-[#E8E5DE]"
                                  >
                                    <option value="expense">Expense</option>
                                    <option value="income">Income</option>
                                  </select>
                                ) : (
                                  <span
                                    className={`px-2 py-0.5 border text-[10px] font-mono uppercase ${
                                      t.type === 'income'
                                        ? 'border-[#C5A46D]/50 bg-[#C5A46D]/10 text-[#C5A46D]'
                                        : 'border-[#3A3E42] bg-[#101112] text-[#A3A3A3]'
                                    }`}
                                  >
                                    {t.type === 'income' ? 'Income' : 'Expense'}
                                  </span>
                                )}
                              </td>

                              <td className="p-3 text-center">
                                <div className="flex items-center gap-1.5 justify-center">
                                  {isEditing ? (
                                    <>
                                      <button onClick={() => saveInlineEdit(t.id)} className="p-1 text-[#C5A46D] cursor-pointer" title="Save">
                                        <Check className="w-3.5 h-3.5" />
                                      </button>
                                      <button onClick={() => setEditingId(null)} className="p-1 text-[#A3A3A3] cursor-pointer" title="Cancel">
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <button onClick={() => startInlineEdit(t)} className="p-1 text-[#A3A3A3] hover:text-[#E8E5DE] cursor-pointer" title="Edit">
                                        <Edit className="w-3.5 h-3.5" />
                                      </button>
                                      <button onClick={() => deleteTransaction(t.id)} className="p-1 text-[#A3A3A3] hover:text-[#C5A46D] cursor-pointer" title="Delete">
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'report' && (
          <div className="space-y-6 max-w-2xl mx-auto select-text pb-16">
            <div className="bg-[#1C1E20] border border-[#2B2E31] p-8 flex flex-col">
              {error && (
                <div className="mb-6 p-3.5 bg-[#101112] border border-[#C5A46D] text-[#E8E5DE] font-medium text-xs">
                  {error}
                </div>
              )}
              {aiReport ? (
                <div className="max-w-none text-xs leading-relaxed text-[#E8E5DE]">
                  {aiReport.split('\n').map((line, idx) => {
                    if (line.startsWith('# ')) {
                      return (
                        <h2 key={idx} className="font-semibold text-lg border-b border-[#2B2E31] pb-2 mt-2 mb-4 text-[#E8E5DE]">
                          {line.slice(2)}
                        </h2>
                      );
                    }
                    if (line.startsWith('## ')) {
                      return (
                        <h3 key={idx} className="font-semibold text-xs uppercase tracking-wider mt-5 mb-2 text-[#C5A46D]">
                          {line.slice(3)}
                        </h3>
                      );
                    }
                    if (line.startsWith('* ') || line.startsWith('- ')) {
                      return (
                        <li key={idx} className="ml-4 list-disc my-1">
                          {line.slice(2)}
                        </li>
                      );
                    }
                    if (line.trim() === '') return <div key={idx} className="h-2" />;
                    return (
                      <p key={idx} className="my-1.5">
                        {line}
                      </p>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-16 flex flex-col items-center justify-center select-none">
                  <div className="w-12 h-12 border border-[#2B2E31] bg-[#101112] flex items-center justify-center mb-4">
                    <Sparkles className="w-5 h-5 text-[#C5A46D]" />
                  </div>
                  <h4 className="font-semibold text-sm text-[#E8E5DE] mb-1.5">No Financial Report Generated</h4>
                  <p className="text-xs text-[#A3A3A3] max-w-sm mb-6 leading-relaxed">
                    Run financial diagnostics to evaluate balances, category breakdown, and spend trajectory.
                  </p>
                  <button
                    onClick={runDiagnostics}
                    className="px-5 py-2 bg-[#C5A46D] hover:bg-[#D4B684] text-[#101112] font-semibold text-xs uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Brain className="w-3.5 h-3.5" /> Run Financial Diagnostics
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
