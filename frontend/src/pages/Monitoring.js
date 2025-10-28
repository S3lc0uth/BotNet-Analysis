import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Shield, Activity, AlertTriangle, Play, Square, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Monitoring = () => {
  const [streamingStats, setStreamingStats] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchStreamingStats();
    fetchAlerts();
    
    const interval = setInterval(() => {
      fetchStreamingStats();
      fetchAlerts();
    }, 2000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchStreamingStats = async () => {
    try {
      const response = await axios.get(`${API}/streaming/stats`);
      setStreamingStats(response.data);
    } catch (err) {
      console.error('Failed to fetch streaming stats:', err);
    }
  };

  const fetchAlerts = async () => {
    try {
      const response = await axios.get(`${API}/alerts/recent?limit=50`);
      if (response.data.alerts) {
        setAlerts(response.data.alerts);
      }
    } catch (err) {
      console.error('Failed to fetch alerts:', err);
    }
  };

  const handleStart = async () => {
    setLoading(true);
    try {
      await axios.post(`${API}/streaming/start`);
      toast.success('Streaming detection started');
      await fetchStreamingStats();
    } catch (err) {
      toast.error('Failed to start streaming');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStop = async () => {
    setLoading(true);
    try {
      await axios.post(`${API}/streaming/stop`);
      toast.success('Streaming detection stopped');
      await fetchStreamingStats();
    } catch (err) {
      toast.error('Failed to stop streaming');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity) => {
    const colors = {
      high: 'bg-red-500/20 text-red-400 border-red-500/30',
      medium: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      low: 'bg-blue-500/20 text-blue-400 border-blue-500/30'
    };
    return colors[severity] || colors.low;
  };

  const getCategoryColor = (category) => {
    const colors = {
      DDoS: 'text-red-400',
      DoS: 'text-orange-400',
      Reconnaissance: 'text-yellow-400',
      Theft: 'text-purple-400'
    };
    return colors[category] || 'text-slate-400';
  };

  const isRunning = streamingStats?.is_running;

  return (
    <div className="space-y-8 fade-in" data-testid="monitoring-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2" data-testid="page-title">Live Monitoring</h1>
          <p className="text-slate-400">Real-time intrusion detection and threat alerts</p>
        </div>
        
        <div className="flex gap-3">
          <Button
            onClick={handleStart}
            disabled={loading || isRunning}
            className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white cyber-button"
            data-testid="start-button"
          >
            <Play className="w-4 h-4 mr-2" />
            Start Detection
          </Button>
          <Button
            onClick={handleStop}
            disabled={loading || !isRunning}
            className="bg-gradient-to-r from-red-500 to-rose-500 hover:from-red-600 hover:to-rose-600 text-white cyber-button"
            data-testid="stop-button"
          >
            <Square className="w-4 h-4 mr-2" />
            Stop Detection
          </Button>
        </div>
      </div>

      {/* Streaming Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className={`glass stat-card ${isRunning ? 'border-green-500/30 glow-green' : 'border-slate-700/50'}`} data-testid="status-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Status</CardTitle>
            <Activity className={`w-5 h-5 ${isRunning ? 'text-green-400' : 'text-slate-500'}`} />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <div className="text-2xl font-bold text-white">
                {isRunning ? 'Running' : 'Stopped'}
              </div>
              {isRunning && <div className="w-3 h-3 bg-green-400 rounded-full pulse-dot"></div>}
            </div>
          </CardContent>
        </Card>

        <Card className="glass stat-card border-blue-500/30" data-testid="processed-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Events Processed</CardTitle>
            <RefreshCw className="w-5 h-5 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">
              {streamingStats?.total_processed?.toLocaleString() || '0'}
            </div>
          </CardContent>
        </Card>

        <Card className="glass stat-card border-red-500/30" data-testid="attacks-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Attacks Detected</CardTitle>
            <AlertTriangle className="w-5 h-5 text-red-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-400">
              {streamingStats?.attacks_detected?.toLocaleString() || '0'}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {streamingStats?.attack_rate?.toFixed(1) || '0'}% attack rate
            </p>
          </CardContent>
        </Card>

        <Card className="glass stat-card border-green-500/30" data-testid="normal-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Normal Traffic</CardTitle>
            <Shield className="w-5 h-5 text-green-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-400">
              {streamingStats?.normal_traffic?.toLocaleString() || '0'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Real-time Alerts */}
      <Card className="glass border-red-500/30" data-testid="alerts-card">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-red-400" />
            Real-Time Alerts
            <Badge className="ml-2 bg-red-500/20 text-red-400">{alerts.length}</Badge>
          </CardTitle>
          <CardDescription className="text-slate-400">
            Live stream of detected threats and anomalies
          </CardDescription>
        </CardHeader>
        <CardContent>
          {alerts.length === 0 ? (
            <div className="text-center py-12" data-testid="no-alerts-message">
              <Shield className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">No alerts detected yet</p>
              <p className="text-sm text-slate-500 mt-2">
                {isRunning ? 'Monitoring traffic...' : 'Start detection to see real-time alerts'}
              </p>
            </div>
          ) : (
            <ScrollArea className="h-[500px] pr-4">
              <div className="space-y-3">
                {alerts.map((alert, index) => (
                  <div
                    key={alert.alert_id}
                    className="p-4 rounded-lg border border-slate-700/50 bg-slate-800/30 hover:bg-slate-800/50 transition-all alert-item"
                    data-testid={`alert-item-${index}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <Badge className={getSeverityColor(alert.severity)}>
                          {alert.severity.toUpperCase()}
                        </Badge>
                        <span className={`font-semibold ${getCategoryColor(alert.attack_category)}`}>
                          {alert.attack_category}
                        </span>
                      </div>
                      <span className="text-xs text-slate-500">
                        {new Date(alert.timestamp).toLocaleTimeString()}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-slate-500 text-xs mb-1">Source</p>
                        <p className="text-slate-300 font-mono">
                          {alert.source.ip}:{alert.source.port}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500 text-xs mb-1">Destination</p>
                        <p className="text-slate-300 font-mono">
                          {alert.destination.ip}:{alert.destination.port}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs">
                      <div className="flex gap-4 text-slate-400">
                        <span>Protocol: <span className="text-blue-400 font-semibold">{alert.traffic_info.protocol.toUpperCase()}</span></span>
                        <span>Packets: <span className="text-white font-semibold">{alert.traffic_info.packets}</span></span>
                        <span>Bytes: <span className="text-white font-semibold">{alert.traffic_info.bytes.toLocaleString()}</span></span>
                      </div>
                      <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/30">
                        Confidence: {(alert.confidence * 100).toFixed(1)}%
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Monitoring;
