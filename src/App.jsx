import Hero from './components/Hero';
import Demo from './components/Demo';

import '../src/App.css';

const App = () => {
  return (
    <main className='app'>
      <div className='blobs' aria-hidden='true'><span /><span /><span /></div>
      <Hero />
      <Demo />
    </main>
  )
}

export default App