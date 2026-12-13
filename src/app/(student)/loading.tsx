export default function StudentWorkspaceLoading() {
  return (
    <div role="status" aria-live="polite" aria-label="Loading workspace">
      <span className="sr-only">Loading your SpeakUp by Mualim workspace…</span>

      {/* Header Row Skeleton */}
      <div
        aria-hidden="true"
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div
            className="skeleton-block"
            style={{ width: '210px', height: '14px' }}
          />
          <div
            className="skeleton-block"
            style={{ width: '290px', maxWidth: '72vw', height: '28px' }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            className="skeleton-block pill"
            style={{ width: '108px', height: '26px' }}
          />
          <div
            className="skeleton-block pill"
            style={{ width: '88px', height: '26px' }}
          />
        </div>
      </div>

      {/* Band 1: Primary Hero Card + Secondary Summary Card */}
      <div
        aria-hidden="true"
        className="grid-12"
        style={{ marginBottom: '22px' }}
      >
        <div
          className="mualim-card col-8"
          style={{
            minHeight: '196px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '16px',
            borderColor: 'var(--teal-100)',
            background: 'linear-gradient(to right, var(--teal-50), var(--surface) 55%)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div
              className="skeleton-block pill"
              style={{ width: '140px', height: '22px' }}
            />
            <div
              className="skeleton-block"
              style={{ width: '68%', height: '24px' }}
            />
            <div
              className="skeleton-block"
              style={{ width: '86%', height: '14px' }}
            />
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div
              className="skeleton-block"
              style={{ width: '160px', height: '38px', borderRadius: '10px' }}
            />
            <div
              className="skeleton-block pill"
              style={{ width: '120px', height: '14px' }}
            />
          </div>
        </div>

        <div
          className="mualim-card col-4"
          style={{
            minHeight: '196px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '14px',
          }}
        >
          <div
            className="skeleton-block"
            style={{ width: '58%', height: '16px' }}
          />
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
            }}
          >
            <div
              className="skeleton-block subtle"
              style={{
                width: '96px',
                height: '96px',
                borderRadius: '50%',
              }}
            />
          </div>
          <div
            className="skeleton-block"
            style={{ width: '74%', height: '13px', margin: '0 auto' }}
          />
        </div>
      </div>

      {/* Band 2: Horizontal Strip Skeleton */}
      <div
        aria-hidden="true"
        className="mualim-card"
        style={{
          marginBottom: '22px',
          padding: '14px 18px',
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: '12px',
        }}
      >
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="skeleton-block subtle"
            style={{ height: '34px', borderRadius: '10px' }}
          />
        ))}
      </div>

      {/* Band 3: Two Balanced Content Cards */}
      <div aria-hidden="true" className="grid-12">
        {[0, 1].map((cardIdx) => (
          <div
            key={cardIdx}
            className="mualim-card col-6"
            style={{
              minHeight: '210px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div
                className="skeleton-block"
                style={{ width: '46%', height: '17px' }}
              />
              <div
                className="skeleton-block pill"
                style={{ width: '76px', height: '22px' }}
              />
            </div>

            {[0, 1, 2].map((rowIdx) => (
              <div
                key={rowIdx}
                className="skeleton-block subtle"
                style={{ height: '42px', borderRadius: '10px' }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
