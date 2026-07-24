import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { Card, SectionTitle, EmptyState } from '../components/ui';
import { Award } from 'lucide-react';

interface Badge { id: string; code: string; label: string; earned_at: string; }

const ALL_BADGES = [
  { code: 'first_transaction', label: 'First Step Logged', hint: 'Log your first transaction' },
  { code: 'logging_champion', label: 'Expense Logging Champion', hint: 'Log 50 transactions' },
  { code: 'saved_10000', label: 'Saved ₹10,000', hint: 'Reach ₹10,000 in lifetime savings' },
  { code: 'no_overspend_month', label: 'No Overspending', hint: "Stay within budget for the month" },
  { code: 'goal_achiever', label: 'Goal Achiever', hint: 'Complete a savings goal' },
];

export default function Badges() {
  const [earned, setEarned] = useState<Badge[]>([]);

  useEffect(() => { api.get('/gamification').then((r) => setEarned(r.badges)); }, []);
  const earnedCodes = new Set(earned.map((b) => b.code));

  return (
    <div>
      <SectionTitle sub="Small wins, tracked — because building good habits deserves recognition.">Badges</SectionTitle>
      {earned.length === 0 && <EmptyState title="No badges earned yet" hint="Log transactions, hit savings goals, and stay within budget to earn them." />}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ALL_BADGES.map((b) => {
          const isEarned = earnedCodes.has(b.code);
          const earnedBadge = earned.find((e) => e.code === b.code);
          return (
            <Card key={b.code} className={isEarned ? 'border-gold/40' : 'opacity-50'}>
              <Award size={20} className={isEarned ? 'text-gold' : 'text-paper-dim'} />
              <p className="font-display text-base mt-2">{b.label}</p>
              <p className="text-xs text-paper-dim mt-1">{b.hint}</p>
              {isEarned && earnedBadge && (
                <p className="text-xs text-sage mt-2">Earned {new Date(earnedBadge.earned_at).toLocaleDateString()}</p>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
