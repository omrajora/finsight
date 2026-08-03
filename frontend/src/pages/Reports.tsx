import { useEffect, useState } from 'react';
import { api, getToken } from '../api/client';
import { Card, SectionTitle, formatMoney } from '../components/ui';
import { Download, FileText } from 'lucide-react';

const PERIODS = [
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'quarterly', label: 'Quarterly' },
  { key: 'yearly', label: 'Yearly' },
];

interface ReportData {
  summary: { income: number; expense: number; net: number; transactionCount: number };
  byCategory: Array<{ category: string; amount: number }>;
}

export default function Reports() {
  const [period, setPeriod] = useState('monthly');
  const [report, setReport] = useState<ReportData | null>(null);

  useEffect(() => { api.get(`/reports/${period}`).then(setReport); }, [period]);

  async function downloadCsv() {
    const apiBase = import.meta.env.VITE_API_BASE_URL || '';
    const res = await fetch(`${apiBase}/api/reports/${period}/export.csv`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finsight-${period}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    async function downloadPdf() {
    const apiBase = import.meta.env.VITE_API_BASE_URL || '';
    const res = await fetch(`${apiBase}/api/reports/${period}/export.pdf`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finsight-${period}-report.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  }
  }

  return (
    <div>
      <SectionTitle sub="Summarized statements you can export and keep.">Reports</SectionTitle>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <div className="flex gap-2 flex-wrap">
          {PERIODS.map((p) => (
            <button key={p.key} onClick={() => setPeriod(p.key)}
              className={`text-sm px-3 py-1.5 rounded-full border ${period === p.key ? 'border-gold text-gold' : 'border-line text-paper-dim'}`}>
              {p.label}
            </button>
          ))}
        </div>
        <button onClick={downloadCsv} className="flex items-center justify-center gap-1.5 text-sm px-4 py-2 rounded-md border border-line text-paper-dim hover:border-gold hover:text-gold transition-colors">
          <Download size={14} /> Export CSV
        </button>
      </div>
      <div className="flex gap-2">
  <button onClick={downloadPdf} className="flex items-center justify-center gap-1.5 text-sm px-4 py-2 rounded-md border border-line text-paper-dim hover:border-gold hover:text-gold transition-colors">
    <FileText size={14} /> Export PDF
  </button>
  <button onClick={downloadCsv} className="flex items-center justify-center gap-1.5 text-sm px-4 py-2 rounded-md border border-line text-paper-dim hover:border-gold hover:text-gold transition-colors">
    <Download size={14} /> Export CSV
  </button>
</div>

      {report && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card><p className="text-xs text-paper-dim">Income</p><p className="font-mono-num text-lg text-sage mt-1">{formatMoney(report.summary.income)}</p></Card>
            <Card><p className="text-xs text-paper-dim">Expense</p><p className="font-mono-num text-lg text-rust mt-1">{formatMoney(report.summary.expense)}</p></Card>
            <Card><p className="text-xs text-paper-dim">Net</p><p className="font-mono-num text-lg text-gold mt-1">{formatMoney(report.summary.net)}</p></Card>
            <Card><p className="text-xs text-paper-dim">Transactions</p><p className="font-mono-num text-lg mt-1">{report.summary.transactionCount}</p></Card>
          </div>

          <Card>
            <p className="text-xs uppercase tracking-wider text-paper-dim mb-3">By Category</p>
            {report.byCategory.map((c) => (
              <div key={c.category} className="flex justify-between text-sm ledger-rule py-2">
                <span>{c.category}</span>
                <span className="font-mono-num">{formatMoney(c.amount)}</span>
              </div>
            ))}
          </Card>
        </>
      )}
    </div>
  );
}
