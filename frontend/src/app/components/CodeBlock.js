export default function CodeBlock({ code }) {
  return (
    <div className="relative">
      <pre className="bg-slate-900 border border-slate-700 rounded-lg p-4 text-xs text-green-300 font-mono overflow-x-auto leading-relaxed whitespace-pre-wrap">
        {code}
      </pre>
      <button
        onClick={() => navigator.clipboard.writeText(code)}
        className="absolute top-2 right-2 text-xs text-slate-500 hover:text-white bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded transition-colors"
      >
        Copy
      </button>
    </div>
  )
}
