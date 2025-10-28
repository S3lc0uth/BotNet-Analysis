import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import '@/App.css';
import Dashboard from '@/pages/Dashboard';
import DataIngestion from '@/pages/DataIngestion';
import Training from '@/pages/Training';
import Evaluation from '@/pages/Evaluation';
import Monitoring from '@/pages/Monitoring';
import Layout from '@/components/Layout';

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/data" element={<DataIngestion />} />
          <Route path="/training" element={<Training />} />
          <Route path="/evaluation" element={<Evaluation />} />
          <Route path="/monitoring" element={<Monitoring />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
