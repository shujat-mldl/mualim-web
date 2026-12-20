export default function StudentWorkspaceLoading() {
  return (
    <div
      className="today-studio-shell"
      role="status"
      aria-live="polite"
      aria-label="Loading workspace"
    >
      <span className="sr-only">Loading your SpeakUp by Mualim workspace…</span>

      {/* Top Welcome & Mastery Bar Skeleton */}
      <div aria-hidden="true" className="today-welcome-bar">
        <div
          className="today-welcome-identity"
          style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
        >
          <div
            className="skeleton-block"
            style={{ width: '240px', maxWidth: '70vw', height: '14px' }}
          />
          <div
            className="skeleton-block"
            style={{ width: '280px', maxWidth: '80vw', height: '24px' }}
          />
        </div>

        <div className="today-welcome-controls">
          <div
            className="skeleton-block pill"
            style={{ width: '132px', height: '40px' }}
          />
        </div>
      </div>

      {/* Band 1: Compact Horizontal Guided Lesson Banner Skeleton */}
      <div aria-hidden="true" className="today-band-1">
        <div
          className="today-unified-command-card"
          style={{
            minHeight: '108px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              flex: '1 1 420px',
              minWidth: 0,
            }}
          >
            <div
              className="skeleton-block subtle"
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '14px',
                flexShrink: 0,
              }}
            />
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                minWidth: 0,
              }}
            >
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <div
                  className="skeleton-block pill"
                  style={{ width: '168px', height: '20px' }}
                />
                <div
                  className="skeleton-block pill"
                  style={{ width: '104px', height: '20px' }}
                />
              </div>
              <div
                className="skeleton-block"
                style={{ width: '68%', height: '22px' }}
              />
              <div
                className="skeleton-block"
                style={{ width: '84%', height: '14px' }}
              />
            </div>
          </div>

          <div
            className="skeleton-block"
            style={{
              width: '156px',
              height: '42px',
              borderRadius: '10px',
              flexShrink: 0,
            }}
          />
        </div>
      </div>

      {/* Co-Located Unit Context Bar Skeleton */}
      <div aria-hidden="true" className="today-unit-context-bar">
        <div
          className="today-unit-context-copy"
          style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
        >
          <div
            className="skeleton-block"
            style={{ width: '160px', height: '12px' }}
          />
          <div
            className="skeleton-block"
            style={{ width: '340px', maxWidth: '80vw', height: '15px' }}
          />
        </div>
        <div
          className="skeleton-block pill"
          style={{ width: '240px', height: '40px' }}
        />
      </div>

      {/* Band 2: Full-Width Guided Lesson Spine Skeleton */}
      <div aria-hidden="true" className="today-band-2">
        <div
          className="mualim-card today-lesson-spine-card"
          style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '12px',
              marginBottom: '2px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                flex: 1,
              }}
            >
              <div style={{ display: 'flex', gap: '8px' }}>
                <div
                  className="skeleton-block pill"
                  style={{ width: '104px', height: '22px' }}
                />
                <div
                  className="skeleton-block pill"
                  style={{ width: '132px', height: '22px' }}
                />
              </div>
              <div
                className="skeleton-block"
                style={{ width: '58%', height: '20px' }}
              />
            </div>
          </div>

          {[0, 1, 2, 3, 4].map((rowIdx) => (
            <div
              key={rowIdx}
              className="skeleton-block subtle"
              style={{ height: '56px', borderRadius: '13px' }}
            />
          ))}

          <div
            className="skeleton-block subtle"
            style={{ height: '40px', borderRadius: '12px', marginTop: 'auto' }}
          />
        </div>
      </div>
    </div>
  );
}
