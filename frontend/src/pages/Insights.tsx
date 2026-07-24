import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { Card, SectionTitle, formatMoney, Badge, EmptyState } from '../components/ui';
import { Sparkles, TrendingUp, AlertTriangle } from 'lucide-react';

interface Insight { type: string; message: string; }
interface Forecast { nextDay: number; nextWeek: number; nextMonth: number; confidence: number; trend?: string; method: string; }
interface Anomaly { category: string; amount: number; averageAmount: number; zScore: number; date: string; merchant?: string; message: string; }

export default function Insights() {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);

  useEffect(() => {
    api.get('/insights/insights').then((r) => setInsights(r.insights));
    api.get('/insights/predictions').then((r) => setForecast(r.forecast));
    api.get('/insights/anomalies').then((r) => setAnomalies(r.anomalies));
  }, []);

  return (
    <div>
      <SectionTitle sub="Pattern recognition over your own spending history — regression-based forecasting and statistical anomaly detection, running entirely on your data.">AI Insights</SectionTitle>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
        <Card>
          <p className="text-xs text-paper-dim mb-1">Next Day</p>
          <p className="font-mono-num text-xl text-gold">{forecast ? formatMoney(forecast.nextDay) : '—'}</p>
        </Card>
        <Card>
          <p className="text-xs text-paper-dim mb-1">Next Week</p>
          <p className="font-mono-num text-xl text-gold">{forecast ? formatMoney(forecast.nextWeek) : '—'}</p>
        </Card>
        <Card>
          <p className="text-xs text-paper-dim mb-1">Next Month</p>
          <p className="font-mono-num text-xl text-gold">{forecast ? formatMoney(forecast.nextMonth) : '—'}</p>
        </Card>
      </div>

      <Card className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <TrendingUp size={14} className="text-mist" />
          <p className="text-xs uppercase tracking-wider text-paper-dim">Forecast Confidence</p>
        </div>
        {forecast && (
          <>
            <div className="flex items-center gap-3 mt-2">
              <div className="flex-1 h-2 bg-line rounded-full overflow-hidden">
                <div className="h-full bg-mist" style={{ width: `${forecast.confidence}%` }} />
              </div>
              <span className="font-mono-num text-sm text-mist">{forecast.confidence}%</span>
            </div>
            <p className="text-xs text-paper-dim mt-2">
              Trend: <span className="text-paper">{forecast.trend || 'stable'}</span> · Method: {forecast.method === 'linear_regression' ? 'Linear Regression' : 'Trailing Average'}
            </p>
          </>
        )}
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={14} className="text-gold" />
            <p className="text-xs uppercase tracking-wider text-paper-dim">Generated Insights</p>
          </div>
          <div className="space-y-3">
            {insights.map((ins, i) => (
              <div key={i} className="flex items-start gap-2 ledger-rule pb-2">
                <Badge tone={ins.type === 'warning' ? 'warning' : ins.type === 'positive' ? 'positive' : 'default'}>{ins.type}</Badge>
                <span className="text-sm text-paper-dim">{ins.message}</span>
              </div>
            ))}
            {insights.length === 0 && <EmptyState title="No insights yet" hint="Log more transactions to unlock trend detection." />}
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={14} className="text-rust" />
            <p className="text-xs uppercase tracking-wider text-paper-dim">Anomaly Detection</p>
          </div>
          <div className="space-y-3">
            {anomalies.map((a, i) => (
              <div key={i} className="ledger-rule pb-2">
                <div className="flex justify-between text-sm">
                  <span>{a.merchant || a.category}</span>
                  <span className="font-mono-num text-rust">{formatMoney(a.amount)}</span>
                </div>
                <p className="text-xs text-paper-dim mt-0.5">
                  avg {formatMoney(a.averageAmount)} · z-score {a.zScore} · {new Date(a.date).toLocaleDateString()}
                </p>
              </div>
            ))}
            {anomalies.length === 0 && <EmptyState title="No unusual spending detected" hint="Statistical z-score analysis over the last 90 days." />}
          </div>
        </Card>
      </div>
    </div>
  );
}
