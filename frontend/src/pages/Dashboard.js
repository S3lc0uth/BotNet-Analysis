import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Activity, Database, Brain, Shield, TrendingUp, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchSystemStats();
    const interval = setInterval(fetchSystemStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchSystemStats = async () => {
    try {
      const response = await axios.get(`${API}/system/stats`);
      setStats(response.data);
      setError(null);
    } catch (err) {
      setError('Failed to fetch system stats');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen" data-testid="loading-indicator">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 fade-in" data-testid="dashboard-page">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold text-white mb-2" data-testid="dashboard-title">
          IoT Intrusion Detection System
        </h1>
        <p className="text-slate-400">Real-time monitoring and ML-powered threat detection using Apache Spark</p>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive" data-testid="error-alert">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Dataset Stats */}
        <Card className="glass stat-card border-blue-500/30" data-testid="dataset-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Dataset Records</CardTitle>
            <Database className="w-5 h-5 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">
              {stats?.dataset?.total_records?.toLocaleString() || '0'}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {stats?.dataset?.attack_percentage?.toFixed(1) || '0'}% attacks detected
            </p>
          </CardContent>
        </Card>

        {/* Models Trained */}
        <Card className="glass stat-card border-purple-500/30" data-testid="models-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Models Trained</CardTitle>
            <Brain className="w-5 h-5 text-purple-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">
              {stats?.total_models || '0'}
            </div>
            <p className="text-xs text-slate-400 mt-1">RF, DT, NaiveBayes</p>
          </CardContent>
        </Card>

        {/* Streaming Status */}
        <Card className="glass stat-card border-green-500/30" data-testid="streaming-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Streaming Status</CardTitle>
            <Activity className="w-5 h-5 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white flex items-center gap-2">
              {stats?.streaming?.is_running ? (
                <>
                  <span className="text-green-400">Active</span>
                  <div className="w-3 h-3 bg-green-400 rounded-full pulse-dot"></div>
                </>
              ) : (
                <span className="text-slate-500">Stopped</span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {stats?.streaming?.total_processed || 0} events processed
            </p>
          </CardContent>
        </Card>

        {/* Attacks Detected */}
        <Card className="glass stat-card border-red-500/30" data-testid="alerts-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Alerts Generated</CardTitle>
            <Shield className="w-5 h-5 text-red-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white text-red-400">
              {stats?.streaming?.attacks_detected || '0'}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {stats?.streaming?.attack_rate?.toFixed(1) || '0'}% attack rate
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Overview */}
        <Card className="glass border-slate-700/50" data-testid="system-overview-card">
          <CardHeader>
            <CardTitle className="text-lg text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-400" />
              System Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center p-3 rounded-lg bg-slate-800/30">
              <span className="text-slate-300">Dataset Status</span>
              <span className="text-sm font-semibold text-green-400">
                {stats?.dataset?.status === 'success' ? 'Ready' : 'Not Ready'}
              </span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-lg bg-slate-800/30">
              <span className="text-slate-300">Normal Traffic</span>
              <span className="text-sm font-semibold text-blue-400">
                {stats?.dataset?.num_normal?.toLocaleString() || '0'}
              </span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-lg bg-slate-800/30">
              <span className="text-slate-300">Attack Traffic</span>
              <span className="text-sm font-semibold text-red-400">
                {stats?.dataset?.num_attacks?.toLocaleString() || '0'}
              </span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-lg bg-slate-800/30">
              <span className="text-slate-300">Streaming Alerts</span>
              <span className="text-sm font-semibold text-yellow-400">
                {stats?.streaming?.alerts_in_queue || '0'}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Quick Start Guide */}
        <Card className="glass border-slate-700/50" data-testid="quick-start-card">
          <CardHeader>
            <CardTitle className="text-lg text-white">Quick Start Guide</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-start gap-3 p-3 rounded-lg bg-gradient-to-r from-blue-500/10 to-transparent border border-blue-500/20">
              <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold">1</div>
              <div>
                <p className="text-sm font-semibold text-white">Generate Dataset</p>
                <p className="text-xs text-slate-400">Create synthetic BoT-IoT traffic data</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-lg bg-gradient-to-r from-purple-500/10 to-transparent border border-purple-500/20">
              <div className="w-6 h-6 rounded-full bg-purple-500 text-white flex items-center justify-center text-sm font-bold">2</div>
              <div>
                <p className="text-sm font-semibold text-white">Train Models</p>
                <p className="text-xs text-slate-400">Train RandomForest, DecisionTree, or NaiveBayes</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-lg bg-gradient-to-r from-green-500/10 to-transparent border border-green-500/20">
              <div className="w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center text-sm font-bold">3</div>
              <div>
                <p className="text-sm font-semibold text-white">Start Detection</p>
                <p className="text-xs text-slate-400">Enable real-time threat monitoring</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
