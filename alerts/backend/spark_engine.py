import os
from pyspark.sql import SparkSession
from pyspark.ml.feature import StringIndexer, MinMaxScaler, VectorAssembler, ChiSqSelector
from pyspark.ml.classification import RandomForestClassifier, DecisionTreeClassifier, NaiveBayes
from pyspark.ml import Pipeline
import logging

logger = logging.getLogger(__name__)

class SparkMLEngine:
    def __init__(self):
        self.spark = None
        self._initialization_attempted = False
    
    def initialize_spark(self):
        """Initialize Spark session (lazy initialization)"""
        if self._initialization_attempted:
            return
        
        self._initialization_attempted = True
        
        try:
            self.spark = SparkSession.builder \
                .appName("IoT_IDS_System") \
                .config("spark.driver.memory", "2g") \
                .config("spark.executor.memory", "2g") \
                .config("spark.sql.shuffle.partitions", "4") \
                .config("spark.driver.host", "127.0.0.1") \
                .config("spark.driver.bindAddress", "127.0.0.1") \
                .master("local[*]") \
                .getOrCreate()
            
            self.spark.sparkContext.setLogLevel("WARN")
            logger.info("Spark session initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize Spark: {e}")
            self.spark = None
            # Don't raise - allow app to start without Spark
    
    def get_spark(self):
        """Get Spark session (initializes if needed)"""
        if self.spark is None and not self._initialization_attempted:
            self.initialize_spark()
        return self.spark
    
    def stop_spark(self):
        """Stop Spark session"""
        if self.spark:
            self.spark.stop()
            logger.info("Spark session stopped")

# Global Spark engine instance (lazy initialization)
spark_engine = SparkMLEngine()
