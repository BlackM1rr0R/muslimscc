// ═══════════════════════════════════════════════════════
// Ortaq xəta kartı — "yükləmək alınmadı" + "Yenidən cəhd et" düyməsi (ui.css → .ui-empty--bad).
//   <ErrorState text={t.loadErr} retryLabel={t.retry} onRetry={load} testId="pr-error" />
// Mətn həmişə var — boş role="alert" render olunmur. compact — siyahının yerində kiçik variant.
// ═══════════════════════════════════════════════════════
import Icon from './Icon'

export default function ErrorState({ text, retryLabel, onRetry, compact = true, testId }) {
  if (!text) return null
  return (
    <div className={`ui-empty ui-empty--card ui-empty--bad${compact ? ' ui-empty--compact' : ''}`} role="alert" data-testid={testId}>
      <Icon name="alert" />
      <p>{text}</p>
      {onRetry && retryLabel && (
        <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={onRetry}>
          <Icon name="refresh" className="ui-btn__icon" /> {retryLabel}
        </button>
      )}
    </div>
  )
}
