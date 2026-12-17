export default function StudentWorkspaceLoading() {
  return (
    <div
      className="today-studio-shell"
      role="status"
      aria-live="polite"
      aria-label="Loading workspace"
    >
      <span className="sr-only">Loading your SpeakUp by Mualim workspace…</span>

      {/* Top Welcome & Context Bar Skeleton */}
      <div aria-hidden="true" className="today-welcome-bar">
        <div
          className="today-welcome-identity"
          style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}
        >
          <div
            className="skeleton-block"
            style={{ width: '240px', maxWidth: '70vw', height: '14px' }}
          />
          <div
            className="skeleton-block"
            style={{ width: '310px', maxWidth: '80vw', height: '30px' }}
          />
        </div>

        <div className="today-welcome-controls">
          <div
            className="skeleton-block pill"
            style={{ width: '116px', height: '36px' }}
          />
          <div
            className="skeleton-block pill"
            style={{ width: '132px', height: '36px' }}
          />
          <div
            className="skeleton-block pill"
            style={{ width: '210px', height: '38px' }}
          />
        </div>
      </div>

      {/* Band 1: Unified Today Command Studio Card Skeleton (Guided Mission + 2-Up Partner Pane) */}
      <div aria-hidden="true" className="today-band-1">
        <div
          className="today-unified-command-card"
          style={{
            minHeight: '256px',
            background:
              'linear-gradient(135deg, var(--teal-50), var(--surface) 60%)',
            borderColor: 'var(--teal-100)',
            boxShadow: 'none',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                className="skeleton-block subtle"
                style={{
                  width: '76px',
                  height: '76px',
                  borderRadius: '18px',
                  flexShrink: 0,
                }}
              />
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <div
                    className="skeleton-block pill"
                    style={{ width: '176px', height: '22px' }}
                  />
                  <div
                    className="skeleton-block pill"
                    style={{ width: '108px', height: '22px' }}
                  />
                </div>
                <div
                  className="skeleton-block"
                  style={{ width: '74%', height: '26px' }}
                />
                <div
                  className="skeleton-block"
                  style={{ width: '88%', height: '14px' }}
                />
              </div>
            </div>

            <div
              className="skeleton-block subtle"
              style={{ width: '100%', height: '58px', borderRadius: '14px' }}
            />

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <div
                className="skeleton-block"
                style={{ width: '158px', height: '40px', borderRadius: '10px' }}
              />
              <div
                className="skeleton-block subtle"
                style={{ width: '148px', height: '40px', borderRadius: '10px' }}
              />
              <div
                className="skeleton-block subtle"
                style={{ width: '124px', height: '40px', borderRadius: '10px' }}
              />
            </div>
          </div>

          <div
            className="today-partner-arena-card"
            style={{ minHeight: '220px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                className="skeleton-block subtle"
                style={{
                  width: '88px',
                  height: '64px',
                  borderRadius: '12px',
                  flexShrink: 0,
                }}
              />
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div
                  className="skeleton-block pill"
                  style={{ width: '140px', height: '18px' }}
                />
                <div
                  className="skeleton-block"
                  style={{ width: '78%', height: '20px' }}
                />
              </div>
            </div>

            <div
              className="skeleton-block subtle"
              style={{ width: '100%', height: '84px', borderRadius: '12px' }}
            />

            <div
              className="skeleton-block"
              style={{ width: '100%', height: '40px', borderRadius: '10px' }}
            />
          </div>
        </div>
      </div>

      {/* Band 2 (7+5): 5-Row Guided Lesson Spine + 3 Stacked Practice Cards Skeleton */}
      <div aria-hidden="true" className="today-band-2">
        <div
          className="mualim-card"
          style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', marginBottom: '4px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <div className="skeleton-block pill" style={{ width: '104px', height: '22px' }} />
                <div className="skeleton-block pill" style={{ width: '132px', height: '22px' }} />
              </div>
              <div className="skeleton-block" style={{ width: '64%', height: '20px' }} />
            </div>
            <div className="skeleton-block pill" style={{ width: '96px', height: '32px' }} />
          </div>

          {[0, 1, 2, 3, 4].map((rowIdx) => (
            <div
              key={rowIdx}
              className="skeleton-block subtle"
              style={{ height: '72px', borderRadius: '15px' }}
            />
          ))}
        </div>

        <div className="today-practice-stack">
          {[0, 1, 2].map((cardIdx) => (
            <div
              key={cardIdx}
              className="mualim-card"
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px' }}>
                <div className="skeleton-block" style={{ width: '54%', height: '18px' }} />
                <div className="skeleton-block pill" style={{ width: '88px', height: '24px' }} />
              </div>
              <div
                className="skeleton-block subtle"
                style={{ height: cardIdx === 0 ? '116px' : '64px', borderRadius: '12px' }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
