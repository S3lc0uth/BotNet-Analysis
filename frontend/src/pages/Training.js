import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Brain, Play, Loader, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Training = () => {
  const [algorithm, setAlgorithm] = useState('RandomForest');
  const [featureSelection, setFeatureSelection] = useState('all');
  const [maxDepth, setMaxDepth] = useState([10]);
  const [numTrees, setNumTrees] = useState([100]);
  const [training, setTraining] = useState(false);
  const [trainingResult, setTrainingResult] = useState(null);

  const handleTrain = async () => {
    setTraining(true);
    setTrainingResult(null);
    
    try {
      const response = await axios.post(`${API}/train`, {
        algorithm,
        feature_selection: featureSelection,
        max_depth: maxDepth[0],
        num_trees: numTrees[0]
      });
      
      setTrainingResult(response.data);
      toast.success(`${algorithm} model trained successfully!`);
    } catch (err) {
      toast.error('Training failed. Please ensure dataset is generated first.');
      console.error(err);
    } finally {
      setTraining(false);
    }
  };

  return (
    <div className="space-y-8 fade-in" data-testid="training-page">
      <div>
        <h1 className="text-4xl font-bold text-white mb-2" data-testid="page-title">Model Training</h1>
        <p className="text-slate-400">Train ML models using Apache Spark MLlib</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Training Configuration */}
        <Card className="glass border-purple-500/30" data-testid="training-config-card">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Brain className="w-6 h-6 text-purple-400" />
              Training Configuration
            </CardTitle>
            <CardDescription className="text-slate-400">
              Configure hyperparameters for model training
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Algorithm Selection */}
            <div className="space-y-2">
              <Label className="text-slate-300">Algorithm</Label>
              <Select value={algorithm} onValueChange={setAlgorithm}>
                <SelectTrigger className="bg-slate-800/50 border-slate-700 text-white" data-testid="algorithm-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  <SelectItem value="RandomForest" className="text-white hover:bg-slate-700">Random Forest</SelectItem>
                  <SelectItem value="DecisionTree" className="text-white hover:bg-slate-700">Decision Tree</SelectItem>
                  <SelectItem value="NaiveBayes" className="text-white hover:bg-slate-700">Naive Bayes</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Feature Selection */}
            <div className="space-y-2">
              <Label className="text-slate-300">Feature Selection</Label>
              <Select value={featureSelection} onValueChange={setFeatureSelection}>
                <SelectTrigger className="bg-slate-800/50 border-slate-700 text-white" data-testid="feature-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  <SelectItem value="all" className="text-white hover:bg-slate-700">All Features</SelectItem>
                  <SelectItem value="top10" className="text-white hover:bg-slate-700">Top 10 (Chi-Square)</SelectItem>
                  <SelectItem value="top5" className="text-white hover:bg-slate-700">Top 5 (Chi-Square)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Max Depth */}
            {algorithm !== 'NaiveBayes' && (
              <div className="space-y-3">
                <div className="flex justify-between">
                  <Label className="text-slate-300">Max Depth</Label>
                  <span className="text-sm text-blue-400 font-semibold">{maxDepth[0]}</span>
                </div>
                <Slider
                  value={maxDepth}
                  onValueChange={setMaxDepth}
                  min={1}
                  max={30}
                  step={1}
                  className="cursor-pointer"
                  data-testid="max-depth-slider"
                />
              </div>
            )}

            {/* Num Trees */}
            {algorithm === 'RandomForest' && (
              <div className="space-y-3">
                <div className="flex justify-between">
                  <Label className="text-slate-300">Number of Trees</Label>
                  <span className="text-sm text-purple-400 font-semibold">{numTrees[0]}</span>
                </div>
                <Slider
                  value={numTrees}
                  onValueChange={setNumTrees}
                  min={10}
                  max={500}
                  step={10}
                  className="cursor-pointer"
                  data-testid="num-trees-slider"
                />
              </div>
            )}

            {/* Train Button */}
            <Button
              onClick={handleTrain}
              disabled={training}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold cyber-button"
              data-testid="train-button"
            >
              {training ? (
                <>
                  <Loader className="w-4 h-4 mr-2 animate-spin" />
                  Training Model...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Start Training
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Training Results */}
        {trainingResult && (
          <Card className="glass border-green-500/30" data-testid="training-results-card">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <CheckCircle2 className="w-6 h-6 text-green-400" />
                Training Results
              </CardTitle>
              <CardDescription className="text-slate-400">
                Model: {trainingResult.model_id}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Metrics Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-gradient-to-br from-blue-500/20 to-blue-500/5 border border-blue-500/30">
                  <p className="text-xs text-slate-400 mb-1">Accuracy</p>
                  <p className="text-2xl font-bold text-blue-400" data-testid="accuracy-metric">
                    {(trainingResult.metrics.accuracy * 100).toFixed(2)}%
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-gradient-to-br from-green-500/20 to-green-500/5 border border-green-500/30">
                  <p className="text-xs text-slate-400 mb-1">F1 Score</p>
                  <p className="text-2xl font-bold text-green-400" data-testid="f1-metric">
                    {(trainingResult.metrics.f1_score * 100).toFixed(2)}%
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-gradient-to-br from-purple-500/20 to-purple-500/5 border border-purple-500/30">
                  <p className="text-xs text-slate-400 mb-1">Precision</p>
                  <p className="text-2xl font-bold text-purple-400" data-testid="precision-metric">
                    {(trainingResult.metrics.precision * 100).toFixed(2)}%
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-gradient-to-br from-pink-500/20 to-pink-500/5 border border-pink-500/30">
                  <p className="text-xs text-slate-400 mb-1">Recall</p>
                  <p className="text-2xl font-bold text-pink-400" data-testid="recall-metric">
                    {(trainingResult.metrics.recall * 100).toFixed(2)}%
                  </p>
                </div>
              </div>

              {/* Confusion Matrix */}
              <div>
                <h3 className="text-sm font-semibold text-slate-300 mb-3">Confusion Matrix</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 rounded-lg bg-slate-800/50 text-center">
                    <p className="text-xs text-slate-400">True Positives</p>
                    <p className="text-xl font-bold text-green-400" data-testid="tp-value">
                      {trainingResult.metrics.confusion_matrix.tp}
                    </p>
                  </div>
                  <div className="p-4 rounded-lg bg-slate-800/50 text-center">
                    <p className="text-xs text-slate-400">True Negatives</p>
                    <p className="text-xl font-bold text-green-400" data-testid="tn-value">
                      {trainingResult.metrics.confusion_matrix.tn}
                    </p>
                  </div>
                  <div className="p-4 rounded-lg bg-slate-800/50 text-center">
                    <p className="text-xs text-slate-400">False Positives</p>
                    <p className="text-xl font-bold text-yellow-400" data-testid="fp-value">
                      {trainingResult.metrics.confusion_matrix.fp}
                    </p>
                  </div>
                  <div className="p-4 rounded-lg bg-slate-800/50 text-center">
                    <p className="text-xs text-slate-400">False Negatives</p>
                    <p className="text-xl font-bold text-yellow-400" data-testid="fn-value">
                      {trainingResult.metrics.confusion_matrix.fn}
                    </p>
                  </div>
                </div>
              </div>

              {/* Training Info */}
              <div className="space-y-2 p-4 rounded-lg bg-slate-800/30">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Training Time</span>
                  <span className="text-white font-semibold">{trainingResult.training_time_seconds.toFixed(2)}s</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Train Records</span>
                  <span className="text-white font-semibold">{trainingResult.train_count.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Test Records</span>
                  <span className="text-white font-semibold">{trainingResult.test_count.toLocaleString()}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Training;
