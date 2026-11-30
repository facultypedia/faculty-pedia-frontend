const Loader = () => (
  <div
    className="fp-route-loader"
    role="status"
    aria-live="polite"
    aria-label="Loading"
  >
    <div className="wrapper">
      <div className="circle" />
      <div className="circle" />
      <div className="circle" />
      <div className="shadow" />
      <div className="shadow" />
      <div className="shadow" />
    </div>
  </div>
);

export default Loader;
