
export default function LoadingSpinner({ label = "Loading..." }) {
  return (
    <div className="sw-spinner-wrap">
      <div className="sw-spinner" />
      <span>{label}</span>
    </div>
  );
}
