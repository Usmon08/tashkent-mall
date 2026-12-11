import React from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'

const root=createRoot(document.getElementById('root')!)
if(import.meta.env.DEV && ['localhost','127.0.0.1','[::1]'].includes(location.hostname) && location.pathname==='/mebella-demo') {
  // This entry never imports the application, auth clients, billing or live APIs.
  const policy=document.createElement('meta')
  policy.httpEquiv='Content-Security-Policy'
  policy.content="connect-src 'none'; form-action 'none'; img-src 'self' data:"
  document.head.appendChild(policy)
  void import('./admin-demo/AdminDemo').then(({default:Demo})=>root.render(<React.StrictMode><Demo/></React.StrictMode>))
} else {
  void Promise.all([import('./App'),import('./ErrorBoundary')]).then(([{default:App},{ErrorBoundary}])=>{
    root.render(<React.StrictMode><ErrorBoundary><App/></ErrorBoundary></React.StrictMode>)
  })
}
