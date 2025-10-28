import asyncio
import json
import random
from datetime import datetime, timezone
import logging
from pathlib import Path
import pandas as pd
import numpy as np
from collections import deque

logger = logging.getLogger(__name__)

ALERTS_DIR = Path("/app/alerts")
ALERTS_DIR.mkdir(parents=True, exist_ok=True)

class StreamingDetectionService:
    def __init__(self):
        self.is_running = False
        self.alerts_queue = deque(maxlen=1000)
        self.alerts_dir = ALERTS_DIR
        self.detection_count = 0
        self.normal_count = 0
    
    async def start_streaming(self):
        """Start simulated streaming detection"""
        if self.is_running:
            return {"status": "already_running", "message": "Streaming detection is already running"}
        
        self.is_running = True
        self.detection_count = 0
        self.normal_count = 0
        
        logger.info("Starting streaming detection service...")
        
        # Start background task
        asyncio.create_task(self._stream_detection_loop())
        
        return {
            "status": "started",
            "message": "Streaming detection service started",
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    
    async def stop_streaming(self):
        """Stop streaming detection"""
        self.is_running = False
        logger.info("Stopping streaming detection service...")
        
        return {
            "status": "stopped",
            "message": "Streaming detection service stopped",
            "total_processed": self.detection_count + self.normal_count,
            "attacks_detected": self.detection_count,
            "normal_traffic": self.normal_count,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    
    async def _stream_detection_loop(self):
        """Background loop for simulated streaming detection"""
        try:
            while self.is_running:
                # Simulate processing IoT traffic event
                event = self._generate_simulated_event()
                
                # Simulate model prediction (80% normal, 20% attack)
                is_attack = random.random() < 0.2
                
                if is_attack:
                    self.detection_count += 1
                    alert = self._create_alert(event)
                    self.alerts_queue.append(alert)
                    
                    # Save alert to file
                    await self._save_alert(alert)
                else:
                    self.normal_count += 1
                
                # Simulate processing delay (adjust for demo speed)
                await asyncio.sleep(random.uniform(0.5, 2.0))
        
        except Exception as e:
            logger.error(f"Streaming detection loop error: {e}")
            self.is_running = False
    
    def _generate_simulated_event(self):
        """Generate simulated IoT traffic event"""
        attack_categories = ['DDoS', 'DoS', 'Reconnaissance', 'Theft']
        protocols = ['tcp', 'udp', 'icmp']
        
        return {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "src_ip": f"192.168.{random.randint(1,255)}.{random.randint(1,255)}",
            "dst_ip": f"10.0.{random.randint(1,255)}.{random.randint(1,255)}",
            "src_port": random.randint(1024, 65535),
            "dst_port": random.randint(1, 65535),
            "protocol": random.choice(protocols),
            "packets": random.randint(1, 1000),
            "bytes": random.randint(40, 100000),
            "duration": round(random.uniform(0.001, 60), 3),
            "predicted_category": random.choice(attack_categories)
        }
    
    def _create_alert(self, event):
        """Create alert from detected attack event"""
        return {
            "alert_id": f"alert_{int(datetime.now(timezone.utc).timestamp() * 1000)}",
            "timestamp": event['timestamp'],
            "severity": random.choice(['high', 'medium', 'low']),
            "attack_category": event['predicted_category'],
            "source": {
                "ip": event['src_ip'],
                "port": event['src_port']
            },
            "destination": {
                "ip": event['dst_ip'],
                "port": event['dst_port']
            },
            "traffic_info": {
                "protocol": event['protocol'],
                "packets": event['packets'],
                "bytes": event['bytes'],
                "duration": event['duration']
            },
            "confidence": round(random.uniform(0.85, 0.99), 4)
        }
    
    async def _save_alert(self, alert):
        """Save alert to file"""
        try:
            date_str = datetime.now(timezone.utc).strftime('%Y%m%d')
            alerts_file = self.alerts_dir / f"alerts_{date_str}.jsonl"
            
            with open(alerts_file, 'a') as f:
                f.write(json.dumps(alert) + '\n')
        except Exception as e:
            logger.error(f"Failed to save alert: {e}")
    
    async def get_recent_alerts(self, limit=50):
        """Get recent alerts"""
        try:
            alerts = list(self.alerts_queue)
            alerts.reverse()  # Most recent first
            
            return {
                "status": "success",
                "alerts": alerts[:limit],
                "total_in_queue": len(alerts)
            }
        except Exception as e:
            logger.error(f"Failed to get recent alerts: {e}")
            return {"status": "error", "message": str(e)}
    
    async def get_streaming_stats(self):
        """Get streaming service statistics"""
        return {
            "status": "running" if self.is_running else "stopped",
            "is_running": self.is_running,
            "total_processed": self.detection_count + self.normal_count,
            "attacks_detected": self.detection_count,
            "normal_traffic": self.normal_count,
            "attack_rate": round(self.detection_count / max(1, self.detection_count + self.normal_count) * 100, 2),
            "alerts_in_queue": len(self.alerts_queue)
        }

# Global instance
streaming_service = StreamingDetectionService()
