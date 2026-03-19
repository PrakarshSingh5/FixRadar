export default function EmptyState({ onTest }) {
  return (
    <div className="text-center py-20">
      <div className="text-5xl mb-4">⬡</div>
      <h2 className="text-lg font-medium text-white mb-2">No errors analysed yet</h2>
      <p className="text-slate-400 text-sm mb-6 max-w-sm mx-auto">
        Connect Sentry or Datadog to start receiving real error reports,
        or fire a test error to see FixRadar in action.
      </p>
      <button
        onClick={onTest}
        className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm rounded-lg transition-colors"
      >
        Trigger test error
      </button>
    </div>
  )
}
