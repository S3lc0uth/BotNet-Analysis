import os
import json
from datetime import datetime, timezone
import logging
from pathlib import Path
from pyspark.ml.feature import StringIndexer, MinMaxScaler, VectorAssembler, ChiSqSelector
from pyspark.ml.classification import RandomForestClassifier, DecisionTreeClassifier, NaiveBayes
from pyspark.ml.evaluation import MulticlassClassificationEvaluator, BinaryClassificationEvaluator
from pyspark.ml import Pipeline
import pandas as pd
from spark_engine import spark_engine

logger = logging.getLogger(__name__)

MODELS_DIR = Path("/app/models")
MODELS_DIR.mkdir(parents=True, exist_ok=True)

DATA_DIR = Path("/app/data/raw/bot-iot")

class ModelTrainingPipeline:
    def __init__(self):
        self.spark = spark_engine.get_spark()
        self.models_dir = MODELS_DIR
        self.data_dir = DATA_DIR
    
    async def preprocess_data(self, feature_selection='all'):
        """Preprocess data with StringIndexer, normalization, and feature selection"""
        try:
            logger.info("Starting data preprocessing...")
            
            csv_path = self.data_dir / "bot_iot_sample.csv"
            if not csv_path.exists():
                raise FileNotFoundError("Dataset not found. Please generate dataset first.")
            
            # Read CSV into Spark DataFrame
            df = self.spark.read.csv(str(csv_path), header=True, inferSchema=True)
            
            logger.info(f"Loaded {df.count()} records")
            
            # String columns to index
            string_cols = ['proto', 'flgs', 'state']
            
            # Numeric features for ML (excluding IDs, timestamps, MACs, IPs)
            numeric_features = [
                'sport', 'dport', 'pkts', 'bytes', 'dur', 'mean', 'stddev',
                'sum', 'min', 'max', 'spkts', 'dpkts', 'sbytes', 'dbytes',
                'rate', 'srate', 'drate'
            ]
            
            # Create StringIndexer stages
            indexers = []
            indexed_cols = []
            for col in string_cols:
                indexer = StringIndexer(inputCol=col, outputCol=f"{col}_indexed", handleInvalid="keep")
                indexers.append(indexer)
                indexed_cols.append(f"{col}_indexed")
            
            # Combine all features
            all_features = numeric_features + indexed_cols
            
            # Vector assembler
            assembler = VectorAssembler(inputCols=all_features, outputCol="features_raw")
            
            # MinMax scaler
            scaler = MinMaxScaler(inputCol="features_raw", outputCol="features_scaled")
            
            # Create preprocessing pipeline
            preprocessing_stages = indexers + [assembler, scaler]
            
            # Add feature selection if specified
            features_col = "features_scaled"
            if feature_selection == 'top10':
                selector = ChiSqSelector(
                    numTopFeatures=10,
                    featuresCol="features_scaled",
                    outputCol="features",
                    labelCol="attack"
                )
                preprocessing_stages.append(selector)
                features_col = "features"
            elif feature_selection == 'top5':
                selector = ChiSqSelector(
                    numTopFeatures=5,
                    featuresCol="features_scaled",
                    outputCol="features",
                    labelCol="attack"
                )
                preprocessing_stages.append(selector)
                features_col = "features"
            
            pipeline = Pipeline(stages=preprocessing_stages)
            
            # Fit and transform
            model = pipeline.fit(df)
            processed_df = model.transform(df)
            
            # Select the appropriate features column
            if feature_selection in ['top10', 'top5']:
                final_df = processed_df.select("attack", "features")
            else:
                # Rename features_scaled to features for consistency
                final_df = processed_df.withColumnRenamed("features_scaled", "features")
            
            # Split train/test (70/30)
            train_df, test_df = final_df.randomSplit([0.7, 0.3], seed=42)
            
            logger.info(f"Preprocessing complete. Train: {train_df.count()}, Test: {test_df.count()}")
            
            return {
                "status": "success",
                "train_count": train_df.count(),
                "test_count": test_df.count(),
                "train_df": train_df,
                "test_df": test_df,
                "feature_selection": feature_selection
            }
        
        except Exception as e:
            logger.error(f"Preprocessing failed: {e}")
            raise
    
    async def train_model(self, algorithm='RandomForest', feature_selection='all', max_depth=10, num_trees=100):
        """Train ML model using Spark MLlib"""
        try:
            logger.info(f"Starting training with {algorithm}...")
            
            # Preprocess data
            prep_result = await self.preprocess_data(feature_selection)
            train_df = prep_result['train_df']
            test_df = prep_result['test_df']
            
            # Select classifier
            if algorithm == 'RandomForest':
                classifier = RandomForestClassifier(
                    labelCol="attack",
                    featuresCol="features",
                    numTrees=num_trees,
                    maxDepth=max_depth,
                    seed=42
                )
            elif algorithm == 'DecisionTree':
                classifier = DecisionTreeClassifier(
                    labelCol="attack",
                    featuresCol="features",
                    maxDepth=max_depth,
                    seed=42
                )
            elif algorithm == 'NaiveBayes':
                classifier = NaiveBayes(
                    labelCol="attack",
                    featuresCol="features"
                )
            else:
                raise ValueError(f"Unknown algorithm: {algorithm}")
            
            # Train model
            start_time = datetime.now(timezone.utc)
            model = classifier.fit(train_df)
            training_time = (datetime.now(timezone.utc) - start_time).total_seconds()
            
            logger.info(f"Training completed in {training_time:.2f}s")
            
            # Make predictions
            predictions = model.transform(test_df)
            
            # Evaluate model
            evaluator_acc = MulticlassClassificationEvaluator(
                labelCol="attack",
                predictionCol="prediction",
                metricName="accuracy"
            )
            
            evaluator_f1 = MulticlassClassificationEvaluator(
                labelCol="attack",
                predictionCol="prediction",
                metricName="f1"
            )
            
            evaluator_precision = MulticlassClassificationEvaluator(
                labelCol="attack",
                predictionCol="prediction",
                metricName="weightedPrecision"
            )
            
            evaluator_recall = MulticlassClassificationEvaluator(
                labelCol="attack",
                predictionCol="prediction",
                metricName="weightedRecall"
            )
            
            accuracy = evaluator_acc.evaluate(predictions)
            f1_score = evaluator_f1.evaluate(predictions)
            precision = evaluator_precision.evaluate(predictions)
            recall = evaluator_recall.evaluate(predictions)
            
            # Compute confusion matrix
            pred_and_labels = predictions.select("prediction", "attack").rdd.map(lambda x: (float(x[0]), float(x[1])))
            metrics_rdd = pred_and_labels.collect()
            
            tp = sum(1 for pred, label in metrics_rdd if pred == 1 and label == 1)
            tn = sum(1 for pred, label in metrics_rdd if pred == 0 and label == 0)
            fp = sum(1 for pred, label in metrics_rdd if pred == 1 and label == 0)
            fn = sum(1 for pred, label in metrics_rdd if pred == 0 and label == 1)
            
            # Save model metadata
            model_id = f"{algorithm}_{feature_selection}_{datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')}"
            
            model_metadata = {
                "model_id": model_id,
                "algorithm": algorithm,
                "feature_selection": feature_selection,
                "hyperparameters": {
                    "max_depth": max_depth,
                    "num_trees": num_trees if algorithm == 'RandomForest' else None
                },
                "metrics": {
                    "accuracy": float(accuracy),
                    "f1_score": float(f1_score),
                    "precision": float(precision),
                    "recall": float(recall),
                    "confusion_matrix": {
                        "tp": tp,
                        "tn": tn,
                        "fp": fp,
                        "fn": fn
                    }
                },
                "training_time_seconds": training_time,
                "train_count": prep_result['train_count'],
                "test_count": prep_result['test_count'],
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
            
            # Save model metadata
            metadata_path = self.models_dir / f"{model_id}_metadata.json"
            with open(metadata_path, 'w') as f:
                json.dump(model_metadata, f, indent=2)
            
            # Save Spark model
            model_path = str(self.models_dir / model_id)
            model.write().overwrite().save(model_path)
            
            logger.info(f"Model saved: {model_id}")
            logger.info(f"Metrics - Accuracy: {accuracy:.4f}, F1: {f1_score:.4f}")
            
            return model_metadata
        
        except Exception as e:
            logger.error(f"Training failed: {e}")
            raise
    
    async def list_models(self):
        """List all trained models"""
        try:
            models = []
            for metadata_file in self.models_dir.glob("*_metadata.json"):
                with open(metadata_file, 'r') as f:
                    models.append(json.load(f))
            
            # Sort by timestamp (newest first)
            models.sort(key=lambda x: x['timestamp'], reverse=True)
            
            return {"status": "success", "models": models}
        
        except Exception as e:
            logger.error(f"Failed to list models: {e}")
            return {"status": "error", "message": str(e)}

# Global instance
training_pipeline = ModelTrainingPipeline()
