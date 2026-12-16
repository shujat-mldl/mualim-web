'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mic } from 'lucide-react';

interface SpeakingWarmUpCardProps {
  topics: string[];
}

export function SpeakingWarmUpCard({ topics }: SpeakingWarmUpCardProps) {
  const router = useRouter();
  const [selectedTopic, setSelectedTopic] = useState<string>(
    topics[0] ?? 'Describing Your Favorite Place in Your City'
  );

  function handleStartWarmUp() {
    const params = new URLSearchParams({
      topic: selectedTopic,
      mode: 'warmup',
    });
    router.push(`/speaking-studio?${params.toString()}`);
  }

  return (
    <section className="mualim-card card-equal col-6">
      <div>
        <div className="card-header">
          <h2 className="card-title">5-Minute Speaking Warm-Up</h2>
          <span className="badge badge-teal">+20 XP / turn</span>
        </div>

        <div className="form-group" style={{ marginBottom: '14px' }}>
          <label className="form-label" htmlFor="sprintTopicSelect">
            Conversation Topic
          </label>
          <select
            id="sprintTopicSelect"
            className="form-select"
            value={selectedTopic}
            onChange={(event) => setSelectedTopic(event.target.value)}
            style={{ fontSize: '13.5px', padding: '9px 12px' }}
          >
            {topics.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="button"
        className="btn btn-outline-teal"
        style={{ width: '100%' }}
        onClick={handleStartWarmUp}
      >
        <Mic size={16} aria-hidden="true" />
        <span>Start 5-Min Speaking Warm-Up</span>
      </button>
    </section>
  );
}
