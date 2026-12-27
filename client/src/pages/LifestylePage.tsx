import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Clock } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { ExperienceLevel, formatLevelLabel } from '../types';

interface LifestyleItem {
  id: string;
  title: string;
  category: string;
  readTimeMin: number;
  summary: string;
  adapted: {
    headline: string;
    guidance: string[];
    actionStep: string;
  };
}

interface LifestyleResponse {
  userLevel: ExperienceLevel;
  experienceLevel: ExperienceLevel;
  totalTopics?: number;
  categories: string[];
  topics: LifestyleItem[];
}

export default function LifestylePage() {
  const [data, setData] = useState<LifestyleResponse | null>(null);
  const [level, setLevel] = useState<ExperienceLevel | ''>('');
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (level) params.set('level', level);
    if (category !== 'all') params.set('category', category);
    apiRequest<LifestyleResponse>(`/lifestyle/tips?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [level, category]);

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#2196F3] dark:text-[#90CAF9]">
              Level-Adaptive Gym Coaching
            </span>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">
              Gym Lifestyle &amp; Education
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Practical habits covering etiquette, sleep, progressive overload, recovery, form, and injury prevention — automatically tailored to your experience level.
            </p>
          </div>

          <div className="flex w-full flex-col gap-1.5 sm:w-auto">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Coaching Depth
            </span>
            <div className="grid w-full grid-cols-3 rounded-xl bg-[#E3F2FD]/70 p-1 dark:bg-[#071426] sm:inline-flex sm:w-auto">
              {(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as ExperienceLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setLevel(lvl)}
                  className={`rounded-lg px-2 py-1.5 text-center text-xs font-bold transition-all sm:px-3 ${
                    (level || data?.experienceLevel) === lvl
                      ? 'bg-[#0D47A1] text-white dark:bg-[#2196F3]'
                      : 'text-[#0D47A1]/75 dark:text-[#AAC4F5]'
                  }`}
                >
                  {formatLevelLabel(lvl)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Category filter */}
        {data && (
          <div className="mt-5 flex flex-wrap gap-2 border-t border-[#AAC4F5]/60 pt-4 dark:border-[#0D47A1]/50">
            <button
              onClick={() => setCategory('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                category === 'all'
                  ? 'bg-[#E3F2FD] text-[#0D47A1] dark:bg-[#2196F3]/20 dark:text-[#90CAF9]'
                  : 'bg-slate-100 text-slate-600 dark:bg-[#071426] dark:text-[#AAC4F5]'
              }`}
            >
              All Topics ({data.totalTopics ?? data.topics.length})
            </button>
            {data.categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  category === cat
                    ? 'bg-[#E3F2FD] dark:bg-[#2196F3]/20 text-[#0D47A1] dark:text-[#90CAF9]'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800/60" />
          ))}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {data?.topics.map((topic) => (
            <article key={topic.id} className="card flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#E3F2FD] dark:bg-[#2196F3]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#0D47A1] dark:text-[#90CAF9]">
                    <BookOpen className="h-3 w-3" /> {topic.category}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3 w-3" /> {topic.readTimeMin} min read
                  </span>
                </div>

                <h2 className="mt-3 font-display text-xl font-bold">{topic.title}</h2>
                <p className="mt-1 text-xs font-semibold text-[#0D47A1] dark:text-[#90CAF9]">
                  {topic.adapted.headline}
                </p>

                <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  {topic.adapted.guidance.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2196F3] dark:text-[#90CAF9]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 rounded-lg border border-[#AAC4F5]/70 bg-[#E3F2FD]/55 p-3.5 text-xs dark:border-[#0D47A1]/60 dark:bg-[#0D47A1]/25">
                <p className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D47A1] dark:text-[#90CAF9]">
                  <ArrowRight className="h-3.5 w-3.5 text-[#2196F3]" /> Action Step
                </p>
                <p className="mt-1 text-slate-700 dark:text-slate-200">{topic.adapted.actionStep}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
