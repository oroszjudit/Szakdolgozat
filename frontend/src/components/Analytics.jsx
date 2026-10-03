import React, { useState } from 'react';

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAILY_HOURS = [2.1, 3.4, 2.8, 4.2, 3.6, 1.8, 2.5];

const SUBJECT_STATS = [
  { subject: 'Mathematics', formattedTime: '12h 40m', percentage: 68 },
  { subject: 'Computer Science', formattedTime: '9h 05m', percentage: 52 },
  { subject: 'Thesis', formattedTime: '7h 20m', percentage: 40 },
  { subject: 'Statistics', formattedTime: '3h 10m', percentage: 18 },
];

const ProgressBar = ({ percentage, height = 12 }) => (
  <div className="rounded-full" style={{ height, background: '#2a1a24' }}>
    <div
      className="h-full rounded-full transition-all duration-500"
      style={{
        width: `${percentage}%`,
        background: 'linear-gradient(90deg,#6f7035,#a9bd4f)',
        boxShadow: '0 0 14px rgba(169,189,79,.4)',
      }}
    />
  </div>
);

export default function Analytics() {
  const [selectedDayIndex, setSelectedDayIndex] = useState(3);

  return (
    <div className="pb-32">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 mt-4">
        <h1 className="disp text-4xl">Your focus</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>A gentle look at how your weeks flow.</p>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          {[
            { label: 'Total study time', value: '42h 15m' },
            { label: 'Today', value: '1h 25m' },
            { label: 'Day streak', value: '5 days' },
            { label: 'Completed sessions', value: '87' },
          ].map(({ label, value }) => (
            <div key={label} className="card p-5" style={{ borderRadius: '28px 20px 28px 20px' }}>
              <div className="text-xs" style={{ color: 'var(--muted)' }}>{label}</div>
              <div className="disp text-3xl mt-2">{value}</div>
            </div>
          ))}
        </div>

        <div className="card p-5 sm:p-7 mt-4" style={{ borderRadius: 30 }}>
          <div className="flex justify-between items-baseline">
            <div className="text-sm font-semibold" style={{ color: 'var(--lime)' }}>Weekly focus trend</div>
            <div className="text-xs" style={{ color: 'var(--muted)' }}>
              {WEEK_DAYS[selectedDayIndex]}: {DAILY_HOURS[selectedDayIndex]}h of focus
            </div>
          </div>
          <div className="flex items-end justify-between gap-2 sm:gap-4 mt-6 px-1 sm:px-6" style={{ height: 260 }}>
            {DAILY_HOURS.map((hours, index) => {
              const isSelected = index === selectedDayIndex;
              const barHeight = Math.round((hours / 5) * 200);
              return (
                <button
                  key={WEEK_DAYS[index]}
                  type="button"
                  onClick={() => setSelectedDayIndex(index)}
                  aria-label={`${WEEK_DAYS[index]} ${hours} hours`}
                  className="flex-1 flex flex-col items-center justify-end h-full gap-3 group"
                >
                  <span className="text-xs transition-opacity" style={{ color: 'var(--cream)', opacity: isSelected ? 1 : 0 }}>
                    {hours}h
                  </span>
                  <span className="relative w-full flex justify-center items-end" style={{ height: `${barHeight}px`, transition: 'height .6s cubic-bezier(.4,1.4,.6,1)' }}>
                    {isSelected && (
                      <span className="absolute -inset-x-5 -inset-y-3 rounded-full" style={{ background: 'radial-gradient(closest-side,rgba(169,189,79,.55),transparent)', filter: 'blur(14px)' }} />
                    )}
                    <span
                      className="relative h-full rounded-full"
                      style={{
                        width: 'min(100%,46px)',
                        background: isSelected
                          ? 'linear-gradient(to top,rgba(95,96,48,.35),rgba(196,212,106,.9))'
                          : 'linear-gradient(to top,rgba(95,96,48,.12),rgba(169,189,79,.42))',
                        boxShadow: isSelected
                          ? '0 0 36px 4px rgba(169,189,79,.45), inset 0 0 14px rgba(236,231,214,.25)'
                          : 'inset 0 0 10px rgba(169,189,79,.12)',
                        transition: 'all .3s',
                      }}
                    />
                  </span>
                  <span className="text-xs sm:text-sm" style={{ color: isSelected ? 'var(--lime)' : 'var(--muted)', fontWeight: isSelected ? 600 : 400 }}>
                    {WEEK_DAYS[index]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid lg:grid-cols-[1.3fr_1fr] gap-4 mt-4">
          <div className="card p-6 sm:p-7" style={{ borderRadius: '30px 22px 30px 22px' }}>
            <div className="text-sm font-semibold" style={{ color: 'var(--lime)' }}>Time by subject</div>
            <div className="mt-5 flex flex-col gap-5">
              {SUBJECT_STATS.map(({ subject, formattedTime, percentage }) => (
                <div key={subject}>
                  <div className="flex justify-between text-sm mb-2">
                    <span>{subject}</span>
                    <span style={{ color: 'var(--muted)' }}>{formattedTime}</span>
                  </div>
                  <ProgressBar percentage={percentage} />
                </div>
              ))}
            </div>
          </div>
          <div className="card p-6 sm:p-7 flex flex-col gap-6" style={{ borderRadius: '22px 30px 22px 30px' }}>
            <div className="text-sm font-semibold" style={{ color: 'var(--lime)' }}>Session health</div>
            <div>
              <div className="text-xs" style={{ color: 'var(--muted)' }}>Average session</div>
              <div className="disp text-3xl mt-1">34 min</div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-2" style={{ color: 'var(--muted)' }}>
                <span>Focus-to-break ratio</span>
                <span style={{ color: 'var(--cream)' }}>5 : 1</span>
              </div>
              <ProgressBar percentage={83} />
            </div>
            <div>
              <div className="text-xs" style={{ color: 'var(--muted)' }}>Late-night sessions this week</div>
              <div className="disp text-3xl mt-1">2</div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}