import './globals.css'

export const metadata = {
  title: 'FixRadar — AI Production Bug Explainer',
  description: 'Know exactly what broke, why, and how to fix it in 30 seconds',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-dark-800 text-slate-200 min-h-screen">
        {children}
      </body>
    </html>
  )
}
