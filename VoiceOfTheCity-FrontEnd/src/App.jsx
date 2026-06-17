import { BrowserRouter, Routes, Route } from 'react-router'
import HomePage from './Pages/1-HomePage/HomePage'
import SubmitReport from './Pages/2-SubmitReportPage/SubmitReportPage'
import AdminDashboard from './Pages/3-AdminDashboard/AdminDashboard'
import ViewReportsUser from './Pages/4-ViewReports-User/ViewReportsUser'

import './App.css'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/submit" element={<SubmitReport />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/viewreports" element={<ViewReportsUser />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App