import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Database, Download, BarChart2, CheckCircle, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const DataIngestion = () => {
  const [numSamples, setNumSamples] = useState(10000);
  const [loading, setLoading] = useState(false);
  const [datasetStats, setDatasetStats] = useState(null);

  useEffect(() => {
    fetchDatasetStats();
  }, []);

  const fetchDatasetStats = async () => {
    try {
      const response = await axios.get(`${API}/data/stats`);
      setDatasetStats(response.data);
    } catch (err) {
      console.error('Failed to fetch dataset stats:', err);
    }
  };

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const response = await axios.post(`${API}/data/generate`, {
        num_samples: parseInt(numSamples)
      });
      
      toast.success('Dataset generated successfully!');
      await fetchDatasetStats();
    } catch (err) {
      toast.error('Failed to generate dataset');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 fade-in" data-testid="data-ingestion-page">
      <div>
        <h1 className="text-4xl font-bold text-white mb-2" data-testid="page-title">Data Ingestion</h1>
        <p className="text-slate-400">Generate and manage BoT-IoT dataset for training</p>
      </div>

      {/* Generate Dataset Card */}
      <Card className="glass border-blue-500/30" data-testid="generate-dataset-card">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Database className="w-6 h-6 text-blue-400" />
            Generate Synthetic Dataset
          </CardTitle>
          <CardDescription className="text-slate-400">
            Create synthetic BoT-IoT network traffic data with realistic attack patterns
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="samples" className="text-slate-300">Number of Samples</Label>
            <Input
              id="samples"
              type="number"
              value={numSamples}
              onChange={(e) => setNumSamples(e.target.value)}
              min="100"
              max="100000"
              className="bg-slate-800/50 border-slate-700 text-white"
              data-testid="samples-input"
            />
            <p className="text-xs text-slate-400">Recommended: 10,000 - 50,000 samples for demo</p>
          </div>

          <Button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold cyber-button"
            data-testid="generate-button"
          >
            {loading ? (
              <>
                <div className="spinner mr-2"></div>
                Generating...
              </>
            ) : (
              <>
                <Download className="w-4 h-4 mr-2" />
                Generate Dataset
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Dataset Statistics */}
      {datasetStats && datasetStats.status === 'success' && (
        <Card className="glass border-slate-700/50" data-testid="dataset-stats-card">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <BarChart2 className="w-6 h-6 text-green-400" />
              Dataset Statistics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Total Records */}
              <div className="p-4 rounded-lg bg-gradient-to-br from-blue-500/20 to-blue-500/5 border border-blue-500/30">
                <p className="text-sm text-slate-400 mb-1">Total Records</p>
                <p className="text-3xl font-bold text-white" data-testid="total-records">
                  {datasetStats.total_records.toLocaleString()}
                </p>
              </div>

              {/* Normal Traffic */}
              <div className="p-4 rounded-lg bg-gradient-to-br from-green-500/20 to-green-500/5 border border-green-500/30">
                <p className="text-sm text-slate-400 mb-1">Normal Traffic</p>
                <p className="text-3xl font-bold text-green-400" data-testid="normal-traffic">
                  {datasetStats.num_normal.toLocaleString()}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {((datasetStats.num_normal / datasetStats.total_records) * 100).toFixed(1)}%
                </p>
              </div>

              {/* Attack Traffic */}
              <div className="p-4 rounded-lg bg-gradient-to-br from-red-500/20 to-red-500/5 border border-red-500/30">
                <p className="text-sm text-slate-400 mb-1">Attack Traffic</p>
                <p className="text-3xl font-bold text-red-400" data-testid="attack-traffic">
                  {datasetStats.num_attacks.toLocaleString()}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {datasetStats.attack_percentage.toFixed(1)}%
                </p>
              </div>
            </div>

            {/* Attack Categories */}
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-slate-300 mb-3">Attack Categories Distribution</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                {Object.entries(datasetStats.categories).map(([category, count]) => (
                  <div
                    key={category}
                    className="p-3 rounded-lg bg-slate-800/30 border border-slate-700/50"
                  >
                    <p className="text-xs text-slate-400">{category}</p>
                    <p className="text-lg font-bold text-white">{count.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Protocol Distribution */}
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-slate-300 mb-3">Protocol Distribution</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {Object.entries(datasetStats.protocols).map(([protocol, count]) => (
                  <div
                    key={protocol}
                    className="p-3 rounded-lg bg-slate-800/30 border border-slate-700/50"
                  >
                    <p className="text-xs text-slate-400 uppercase">{protocol}</p>
                    <p className="text-lg font-bold text-white">{count.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* File Info */}
            <div className="mt-6 p-4 rounded-lg bg-slate-800/30 flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Dataset File Size</p>
                <p className="text-lg font-semibold text-white">{datasetStats.file_size_mb} MB</p>
              </div>
              <CheckCircle className="w-6 h-6 text-green-400" />
            </div>
          </CardContent>
        </Card>
      )}

      {/* No Dataset Alert */}
      {datasetStats && datasetStats.status === 'no_data' && (
        <Alert className="glass border-yellow-500/50" data-testid="no-data-alert">
          <AlertCircle className="h-4 w-4 text-yellow-400" />
          <AlertDescription className="text-slate-300">
            {datasetStats.message}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};

export default DataIngestion;
