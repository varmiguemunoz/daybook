export function HomeSkeleton() {
  return (
    <div className="page home" aria-busy="true">
      <div className="home-head" aria-hidden="true">
        <div className="home-hello">
          <span className="skel" style={{ width: 220, height: 14 }} />
          <span className="skel" style={{ width: 360, height: 40, marginTop: 12 }} />
        </div>
      </div>
      <div className="home-grid" aria-hidden="true">
        {['day', 'pace', 'flow', 'team'].map(area => (
          <div key={area} className={`panel home-${area} home-skel`}>
            <span className="skel" style={{ width: '40%', height: 12 }} />
            <span className="skel" style={{ width: '100%', height: 64 }} />
            <span className="skel" style={{ width: '75%', height: 12 }} />
            <span className="skel" style={{ width: '60%', height: 12 }} />
          </div>
        ))}
      </div>
    </div>
  );
}
