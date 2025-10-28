import os
import pandas as pd
import numpy as np
from datetime import datetime, timezone
import logging
from pathlib import Path
import requests
from io import StringIO

logger = logging.getLogger(__name__)

DATA_DIR = Path("/app/data")
RAW_DIR = DATA_DIR / "raw" / "bot-iot"
PROCESSED_DIR = DATA_DIR / "processed"

# Create directories
RAW_DIR.mkdir(parents=True, exist_ok=True)
PROCESSED_DIR.mkdir(parents=True, exist_ok=True)

# Sample BoT-IoT dataset columns based on research paper
BOT_IOT_COLUMNS = [
    'pkSeqID', 'stime', 'flgs', 'proto', 'saddr', 'sport', 'daddr', 'dport',
    'pkts', 'bytes', 'state', 'ltime', 'seq', 'dur', 'mean', 'stddev',
    'smac', 'dmac', 'sum', 'min', 'max', 'soui', 'doui', 'sco', 'dco',
    'spkts', 'dpkts', 'sbytes', 'dbytes', 'rate', 'srate', 'drate',
    'attack', 'category', 'subcategory'
]

class DataIngestionPipeline:
    def __init__(self):
        self.raw_dir = RAW_DIR
        self.processed_dir = PROCESSED_DIR
    
    async def generate_synthetic_dataset(self, num_samples=10000):
        """Generate synthetic BoT-IoT dataset for demo purposes"""
        try:
            logger.info(f"Generating synthetic dataset with {num_samples} samples")
            
            # Attack types and categories
            attack_types = [0, 1]  # 0: Normal, 1: Attack
            categories = ['Normal', 'DDoS', 'DoS', 'Reconnaissance', 'Theft']
            subcategories = [
                'Normal', 'HTTP', 'TCP', 'UDP', 'OS_Fingerprint', 
                'Service_Scan', 'Data_Exfiltration', 'Keylogging'
            ]
            
            protocols = ['tcp', 'udp', 'icmp', 'arp']
            flags = ['S', 'SA', 'A', 'FA', 'R', 'PA']
            states = ['CON', 'INT', 'FIN', 'REQ', 'RST']
            
            # Generate synthetic data
            data = {
                'pkSeqID': range(1, num_samples + 1),
                'stime': [datetime.now(timezone.utc).timestamp() for _ in range(num_samples)],
                'flgs': np.random.choice(flags, num_samples),
                'proto': np.random.choice(protocols, num_samples),
                'saddr': [f"192.168.{np.random.randint(1,255)}.{np.random.randint(1,255)}" for _ in range(num_samples)],
                'sport': np.random.randint(1024, 65535, num_samples),
                'daddr': [f"10.0.{np.random.randint(1,255)}.{np.random.randint(1,255)}" for _ in range(num_samples)],
                'dport': np.random.randint(1, 65535, num_samples),
                'pkts': np.random.randint(1, 1000, num_samples),
                'bytes': np.random.randint(40, 100000, num_samples),
                'state': np.random.choice(states, num_samples),
                'ltime': np.random.uniform(0.001, 10, num_samples),
                'seq': np.random.randint(0, 2**32, num_samples),
                'dur': np.random.uniform(0, 300, num_samples),
                'mean': np.random.uniform(0, 1000, num_samples),
                'stddev': np.random.uniform(0, 500, num_samples),
                'smac': [f"{np.random.randint(0,255):02x}:{np.random.randint(0,255):02x}:{np.random.randint(0,255):02x}:{np.random.randint(0,255):02x}:{np.random.randint(0,255):02x}:{np.random.randint(0,255):02x}" for _ in range(num_samples)],
                'dmac': [f"{np.random.randint(0,255):02x}:{np.random.randint(0,255):02x}:{np.random.randint(0,255):02x}:{np.random.randint(0,255):02x}:{np.random.randint(0,255):02x}:{np.random.randint(0,255):02x}" for _ in range(num_samples)],
                'sum': np.random.randint(0, 100000, num_samples),
                'min': np.random.randint(0, 1000, num_samples),
                'max': np.random.randint(1000, 10000, num_samples),
                'soui': [f"{np.random.randint(0,255):02x}{np.random.randint(0,255):02x}{np.random.randint(0,255):02x}" for _ in range(num_samples)],
                'doui': [f"{np.random.randint(0,255):02x}{np.random.randint(0,255):02x}{np.random.randint(0,255):02x}" for _ in range(num_samples)],
                'sco': ['US' for _ in range(num_samples)],
                'dco': ['US' for _ in range(num_samples)],
                'spkts': np.random.randint(1, 500, num_samples),
                'dpkts': np.random.randint(1, 500, num_samples),
                'sbytes': np.random.randint(40, 50000, num_samples),
                'dbytes': np.random.randint(40, 50000, num_samples),
                'rate': np.random.uniform(1, 1000, num_samples),
                'srate': np.random.uniform(1, 500, num_samples),
                'drate': np.random.uniform(1, 500, num_samples),
            }
            
            # Generate labels with realistic distribution (80% normal, 20% attack)
            attacks = np.random.choice(attack_types, num_samples, p=[0.8, 0.2])
            data['attack'] = attacks
            
            # Assign categories based on attack label
            data['category'] = [categories[0] if a == 0 else np.random.choice(categories[1:]) for a in attacks]
            data['subcategory'] = [
                subcategories[0] if a == 0 else np.random.choice(subcategories[1:]) 
                for a in attacks
            ]
            
            df = pd.DataFrame(data)
            
            # Save to CSV
            csv_path = self.raw_dir / "bot_iot_sample.csv"
            df.to_csv(csv_path, index=False)
            
            logger.info(f"Synthetic dataset saved to {csv_path}")
            
            return {
                "status": "success",
                "file_path": str(csv_path),
                "num_samples": num_samples,
                "num_attacks": int(np.sum(attacks)),
                "num_normal": int(num_samples - np.sum(attacks)),
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
        
        except Exception as e:
            logger.error(f"Failed to generate synthetic dataset: {e}")
            raise
    
    async def get_dataset_stats(self):
        """Get statistics about the ingested dataset"""
        try:
            csv_path = self.raw_dir / "bot_iot_sample.csv"
            
            if not csv_path.exists():
                return {
                    "status": "no_data",
                    "message": "No dataset found. Please generate or upload a dataset first."
                }
            
            df = pd.read_csv(csv_path)
            
            stats = {
                "status": "success",
                "total_records": len(df),
                "num_attacks": int(df['attack'].sum()),
                "num_normal": int((df['attack'] == 0).sum()),
                "attack_percentage": float((df['attack'].sum() / len(df)) * 100),
                "categories": df['category'].value_counts().to_dict(),
                "protocols": df['proto'].value_counts().to_dict(),
                "file_size_mb": round(csv_path.stat().st_size / (1024 * 1024), 2)
            }
            
            return stats
        
        except Exception as e:
            logger.error(f"Failed to get dataset stats: {e}")
            return {"status": "error", "message": str(e)}

# Global instance
ingestion_pipeline = DataIngestionPipeline()
