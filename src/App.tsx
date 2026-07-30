import { Route, Routes } from 'react-router-dom'
import Header from './components/Header'
import HomeView from './pages/Home/HomeView'
import FavouriteView from './pages/Favourites/FavouriteView'

function App() {
  return (
    <div>
      <Header />
      <Routes>
        <Route path="/" element={<HomeView />} />
        <Route path="/favourites" element={<FavouriteView />} />
      </Routes>
    </div>
  )
}

export default App
