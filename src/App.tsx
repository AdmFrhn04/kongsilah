import { useEffect } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { useStore } from './lib/store'
import { Layout } from './components/Layout'
import { ToastHost } from './components/ui'
import { Home } from './screens/Home'
import { NewSplit } from './screens/NewSplit'
import { SplitDetail } from './screens/SplitDetail'
import { FriendView } from './screens/FriendView'
import { Confirm } from './screens/Confirm'
import { Groups, GroupDetail } from './screens/Groups'
import { Stats } from './screens/Stats'
import { Settings } from './screens/Settings'

export default function App() {
  const { profile } = useStore()
  useEffect(() => {
    document.documentElement.classList.toggle('dark', profile.dark)
    document.documentElement.lang = profile.lang
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', profile.dark ? '#101A2C' : '#E6F2EE')
  }, [profile.dark, profile.lang])

  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/groups" element={<Groups />} />
          <Route path="/groups/:id" element={<GroupDetail />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/split/:id" element={<SplitDetail />} />
        </Route>
        <Route path="/new" element={<div className="mx-auto max-w-[480px] px-4"><NewSplit /></div>} />
        <Route path="/s/:data" element={<FriendView />} />
        <Route path="/c/:id/:pid" element={<Confirm />} />
        <Route path="*" element={<Layout />}>
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
      <ToastHost />
    </HashRouter>
  )
}
