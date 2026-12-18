import './common.css';

export default function Loader({ text = 'Loading...', fullPage = false }) {
  if (fullPage) {
    return (
      <div className="ui-spinner-fullpage" role="status" aria-live="polite">
        <div className="ui-spinner ui-spinner-lg" />
        <span>{text}</span>
      </div>
    );
  }

  return (
    <div className="ui-spinner-wrap" role="status" aria-live="polite">
      <div className="ui-spinner" />
      {text && <span>{text}</span>}
    </div>
  );
}
