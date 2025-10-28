import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BarChart3, Trophy, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Evaluation = () => {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchModels();
    const interval = setInterval(fetchModels, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchModels = async () => {
    try {
      const response = await axios.get(`${API}/models`);
      setModels(response.data.models || []);
    } catch (err) {
      console.error('Failed to fetch models:', err);
    } finally {
      setLoading(false);
    }
  };

  const getAlgorithmBadge = (algorithm) => {
    const colors = {
      RandomForest: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      DecisionTree: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
      NaiveBayes: 'bg-pink-500/20 text-pink-400 border-pink-500/30'
    };
    return colors[algorithm] || 'bg-slate-500/20 text-slate-400';
  };

  const getBestModel = () => {
    if (models.length === 0) return null;
    return models.reduce((best, current) => 
      (current.metrics.f1_score > best.metrics.f1_score) ? current : best
    );
  };

  const bestModel = getBestModel();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen" data-testid="loading-indicator">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 fade-in" data-testid="evaluation-page">
      <div>
        <h1 className="text-4xl font-bold text-white mb-2" data-testid="page-title">Model Evaluation</h1>
        <p className="text-slate-400">Compare performance metrics across trained models</p>
      </div>

      {/* Best Model Highlight */}
      {bestModel && (
        <Card className="glass border-yellow-500/30 glow-gold" data-testid="best-model-card">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Trophy className="w-6 h-6 text-yellow-400" />
              Best Performing Model
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-slate-400 mb-1">Model ID</p>
                <p className="text-sm font-mono text-white truncate">{bestModel.model_id}</p>
              </div>
              <div>
                <p className="text-sm text-slate-400 mb-1">Algorithm</p>
                <Badge className={getAlgorithmBadge(bestModel.algorithm)}>
                  {bestModel.algorithm}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-slate-400 mb-1">F1 Score</p>
                <p className="text-2xl font-bold text-green-400" data-testid="best-f1-score">
                  {(bestModel.metrics.f1_score * 100).toFixed(2)}%
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-400 mb-1">Accuracy</p>
                <p className="text-2xl font-bold text-blue-400" data-testid="best-accuracy">
                  {(bestModel.metrics.accuracy * 100).toFixed(2)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Models Comparison */}
      <Card className="glass border-slate-700/50" data-testid="models-table-card">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-blue-400" />
            All Models Comparison
          </CardTitle>
        </CardHeader>
        <CardContent>
          {models.length === 0 ? (
            <div className="text-center py-12" data-testid="no-models-message">
              <TrendingUp className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">No models trained yet</p>
              <p className="text-sm text-slate-500 mt-2">Train your first model to see evaluation metrics</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-slate-700 hover:bg-slate-800/30">
                    <TableHead className="text-slate-400">Model ID</TableHead>
                    <TableHead className="text-slate-400">Algorithm</TableHead>
                    <TableHead className="text-slate-400">Features</TableHead>
                    <TableHead className="text-slate-400 text-right">Accuracy</TableHead>
                    <TableHead className="text-slate-400 text-right">F1 Score</TableHead>
                    <TableHead className="text-slate-400 text-right">Precision</TableHead>
                    <TableHead className="text-slate-400 text-right">Recall</TableHead>
                    <TableHead className="text-slate-400 text-right">Training Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {models.map((model, index) => (
                    <TableRow
                      key={model.model_id}
                      className="border-slate-700 hover:bg-slate-800/30"
                      data-testid={`model-row-${index}`}
                    >
                      <TableCell className="font-mono text-sm text-slate-300">
                        {model.model_id.slice(0, 30)}...
                      </TableCell>
                      <TableCell>
                        <Badge className={getAlgorithmBadge(model.algorithm)}>
                          {model.algorithm}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-slate-300 text-sm">
                        {model.feature_selection === 'all' ? 'All Features' : 
                         model.feature_selection === 'top10' ? 'Top 10' : 'Top 5'}
                      </TableCell>
                      <TableCell className="text-right text-blue-400 font-semibold">
                        {(model.metrics.accuracy * 100).toFixed(2)}%
                      </TableCell>
                      <TableCell className="text-right text-green-400 font-semibold">
                        {(model.metrics.f1_score * 100).toFixed(2)}%
                      </TableCell>
                      <TableCell className="text-right text-purple-400 font-semibold">
                        {(model.metrics.precision * 100).toFixed(2)}%
                      </TableCell>
                      <TableCell className="text-right text-pink-400 font-semibold">
                        {(model.metrics.recall * 100).toFixed(2)}%
                      </TableCell>
                      <TableCell className="text-right text-slate-300">
                        {model.training_time_seconds.toFixed(2)}s
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Performance Insights */}
      {models.length > 0 && (
        <Card className="glass border-slate-700/50" data-testid="insights-card">
          <CardHeader>
            <CardTitle className="text-white">Performance Insights</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                <p className="text-sm text-slate-400 mb-1">Average Accuracy</p>
                <p className="text-2xl font-bold text-blue-400">
                  {(models.reduce((sum, m) => sum + m.metrics.accuracy, 0) / models.length * 100).toFixed(2)}%
                </p>
              </div>
              <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/20">
                <p className="text-sm text-slate-400 mb-1">Average F1 Score</p>
                <p className="text-2xl font-bold text-green-400">
                  {(models.reduce((sum, m) => sum + m.metrics.f1_score, 0) / models.length * 100).toFixed(2)}%
                </p>
              </div>
              <div className="p-4 rounded-lg bg-purple-500/10 border border-purple-500/20">
                <p className="text-sm text-slate-400 mb-1">Total Models</p>
                <p className="text-2xl font-bold text-purple-400">{models.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Evaluation;
