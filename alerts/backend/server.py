from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone

# Import ML pipelines
from data_ingestion import ingestion_pipeline
from model_training import training_pipeline
from streaming_detection import streaming_service

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="IoT IDS System API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str

class DatasetGenerateRequest(BaseModel):
    num_samples: int = Field(default=10000, ge=100, le=100000)

class TrainingRequest(BaseModel):
    algorithm: str = Field(default="RandomForest")
    feature_selection: str = Field(default="all")
    max_depth: int = Field(default=10, ge=1, le=30)
    num_trees: int = Field(default=100, ge=10, le=500)


# ============== Basic Routes ==============
@api_router.get("/")
async def root():
    return {
        "message": "IoT IDS System API",
        "version": "1.0.0",
        "status": "operational"
    }

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    
    _ = await db.status_checks.insert_one(doc)
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])
    
    return status_checks


# ============== Data Ingestion Routes ==============
@api_router.post("/data/generate")
async def generate_dataset(request: DatasetGenerateRequest):
    """Generate synthetic BoT-IoT dataset"""
    try:
        result = await ingestion_pipeline.generate_synthetic_dataset(request.num_samples)
        
        # Store metadata in MongoDB
        await db.datasets.insert_one({
            **result,
            "_id": str(uuid.uuid4())
        })
        
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/data/stats")
async def get_dataset_stats():
    """Get dataset statistics"""
    try:
        return await ingestion_pipeline.get_dataset_stats()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============== Model Training Routes ==============
@api_router.post("/train")
async def train_model(request: TrainingRequest):
    """Train ML model"""
    try:
        result = await training_pipeline.train_model(
            algorithm=request.algorithm,
            feature_selection=request.feature_selection,
            max_depth=request.max_depth,
            num_trees=request.num_trees
        )
        
        # Store in MongoDB
        await db.models.insert_one({
            **result,
            "_id": result['model_id']
        })
        
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/models")
async def list_models():
    """List all trained models"""
    try:
        models = await db.models.find({}, {"_id": 0}).to_list(100)
        return {"status": "success", "models": models}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/models/{model_id}")
async def get_model_details(model_id: str):
    """Get specific model details"""
    try:
        model = await db.models.find_one({"model_id": model_id}, {"_id": 0})
        if not model:
            raise HTTPException(status_code=404, detail="Model not found")
        return model
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============== Streaming Detection Routes ==============
@api_router.post("/streaming/start")
async def start_streaming():
    """Start streaming detection service"""
    try:
        return await streaming_service.start_streaming()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/streaming/stop")
async def stop_streaming():
    """Stop streaming detection service"""
    try:
        return await streaming_service.stop_streaming()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/streaming/stats")
async def get_streaming_stats():
    """Get streaming service statistics"""
    try:
        return await streaming_service.get_streaming_stats()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/alerts/recent")
async def get_recent_alerts(limit: int = 50):
    """Get recent alerts"""
    try:
        return await streaming_service.get_recent_alerts(limit)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============== System Stats Route ==============
@api_router.get("/system/stats")
async def get_system_stats():
    """Get overall system statistics"""
    try:
        dataset_stats = await ingestion_pipeline.get_dataset_stats()
        models = await db.models.find({}, {"_id": 0}).to_list(100)
        streaming_stats = await streaming_service.get_streaming_stats()
        
        return {
            "status": "success",
            "dataset": dataset_stats,
            "total_models": len(models),
            "streaming": streaming_stats,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()