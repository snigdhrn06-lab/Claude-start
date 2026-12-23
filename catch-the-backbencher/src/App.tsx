import { Component, useEffect, type ReactNode } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { Shell } from './components/Shell.tsx'
import { btn, Empty, LinkButton } from './components/ui.tsx'
import { Catch } from './pages/Catch.tsx'
import { CoursePage } from './pages/Course.tsx'
import { Courses } from './pages/Courses.tsx'
import { Dashboard } from './pages/Dashboard.tsx'
import { FilePage } from './pages/File.tsx'
import { NotePage } from './pages/Note.tsx'
import { Notes } from './pages/Notes.tsx'
import { Play } from './pages/Play.tsx'
import { Settings } from './pages/Settings.tsx'
import { Weeks } from './pages/Weeks.tsx'

const TITLES: [RegExp, string][] = [[/^\/$/, 'Dashboard'], [/^\/courses/, 'My courses'], [/^\/files/, 'File'], [/^\/catch/, 'Catch Bunk'], [/^\/play/, 'Catch Bunk'], [/^\/notes/, 'My notes'], [/^\/weeks/, 'Weeks Kept'], [/^\/settings/, 'Profile and settings']]

class Safe extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() {
    if (!this.state.bad) return this.props.children
    return <div className="mx-auto max-w-xl p-6 pt-20"><Empty mood="caught" title="This one's on us, not Bunk">Something broke on this screen. Your notes are safe in this browser.<br /><a className={btn('cobalt')} href="/">Back to the dashboard</a></Empty></div>
  }
}

export function App() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = `${TITLES.find(([r]) => r.test(pathname))?.[1] ?? 'Not found'} | Catch the Backbencher`
  }, [pathname])
  return (
    <Safe>
      <Routes>
        <Route path="/play/:id" element={<Play key={pathname} />} />
        <Route element={<Shell />}>
          <Route index element={<Dashboard />} />
          <Route path="courses" element={<Courses />} />
          <Route path="courses/:id" element={<CoursePage key={pathname} />} />
          <Route path="files/:id" element={<FilePage key={pathname} />} />
          <Route path="catch" element={<Catch />} />
          <Route path="notes" element={<Notes />} />
          <Route path="notes/:id" element={<NotePage key={pathname} />} />
          <Route path="weeks" element={<Weeks />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Empty mood="think" title="Bunk swears this page exists">It doesn't.<br /><LinkButton to="/">Back to the dashboard</LinkButton></Empty>} />
        </Route>
      </Routes>
    </Safe>
  )
}
