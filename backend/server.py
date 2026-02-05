from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
import qrcode
import io
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
SECRET_KEY = os.environ.get('JWT_SECRET', 'galaxy-granite-secret-key-2024')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 24

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

app = FastAPI(title="Galaxy Granite Dispatch System")
api_router = APIRouter(prefix="/api")

# ==================== MODELS ====================

class UserCreate(BaseModel):
    username: str
    password: str
    full_name: str
    role: str = "operator"  # operator, supervisor, admin

class UserResponse(BaseModel):
    id: str
    username: str
    full_name: str
    role: str
    created_at: str

class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class SlabCreate(BaseModel):
    slab_id: str  # GG-26-A-045781
    length: float
    width: float
    thickness: float
    quality: str  # commercial, low_commercial
    cutting_date: str
    remarks: Optional[str] = ""

class SlabResponse(BaseModel):
    id: str
    slab_id: str
    length: float
    width: float
    thickness: float
    area_sqft: float
    quality: str
    cutting_date: str
    remarks: str
    qr_code: str
    status: str  # available, dispatched, archived
    created_at: str
    created_by: str

class DispatchCreate(BaseModel):
    slab_id: str
    vehicle_number: str
    party_name: str
    loaded_by: str
    manual_entry: bool = False

class DispatchResponse(BaseModel):
    id: str
    slab_id: str
    slab_details: dict
    vehicle_number: str
    party_name: str
    loaded_by: str
    dispatch_date: str
    dispatch_time: str
    manual_entry: bool
    created_by: str

class DailySummary(BaseModel):
    date: str
    total_slabs: int
    total_sqft: float
    quality_breakup: dict
    vehicle_wise: List[dict]
    party_wise: List[dict]
    manual_entries: int
    exceptions: List[dict]

# ==================== AUTH HELPERS ====================

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = await db.users.find_one({"username": username}, {"_id": 0})
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return user

async def require_role(allowed_roles: List[str], user: dict = Depends(get_current_user)):
    if user["role"] not in allowed_roles:
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    return user

# ==================== QR CODE HELPER ====================

def generate_qr_code(data: str) -> str:
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    return base64.b64encode(buffer.getvalue()).decode()

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=UserResponse, status_code=201)
async def register_user(user: UserCreate, current_user: dict = Depends(get_current_user)):
    # Only admin can create users
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admin can create users")
    
    existing = await db.users.find_one({"username": user.username})
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    user_doc = {
        "id": str(uuid.uuid4()),
        "username": user.username,
        "password_hash": get_password_hash(user.password),
        "full_name": user.full_name,
        "role": user.role,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    return UserResponse(
        id=user_doc["id"],
        username=user_doc["username"],
        full_name=user_doc["full_name"],
        role=user_doc["role"],
        created_at=user_doc["created_at"]
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(request: LoginRequest):
    user = await db.users.find_one({"username": request.username}, {"_id": 0})
    if not user or not verify_password(request.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token = create_access_token(data={"sub": user["username"]})
    
    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse(
            id=user["id"],
            username=user["username"],
            full_name=user["full_name"],
            role=user["role"],
            created_at=user["created_at"]
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(
        id=current_user["id"],
        username=current_user["username"],
        full_name=current_user["full_name"],
        role=current_user["role"],
        created_at=current_user["created_at"]
    )

@api_router.get("/auth/users", response_model=List[UserResponse])
async def get_users(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admin can view users")
    
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return [UserResponse(**u) for u in users]

@api_router.delete("/auth/users/{user_id}")
async def delete_user(user_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admin can delete users")
    
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User deleted successfully"}

# ==================== SLAB ROUTES ====================

@api_router.post("/slabs", response_model=SlabResponse, status_code=201)
async def create_slab(slab: SlabCreate, current_user: dict = Depends(get_current_user)):
    # Check if slab_id already exists
    existing = await db.slabs.find_one({"slab_id": slab.slab_id})
    if existing:
        raise HTTPException(status_code=400, detail="Slab ID already exists")
    
    area_sqft = (slab.length * slab.width) / 144  # assuming inches to sqft
    qr_code = generate_qr_code(slab.slab_id)
    
    slab_doc = {
        "id": str(uuid.uuid4()),
        "slab_id": slab.slab_id,
        "length": slab.length,
        "width": slab.width,
        "thickness": slab.thickness,
        "area_sqft": round(area_sqft, 2),
        "quality": slab.quality,
        "cutting_date": slab.cutting_date,
        "remarks": slab.remarks or "",
        "qr_code": qr_code,
        "status": "available",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["username"]
    }
    await db.slabs.insert_one(slab_doc)
    
    return SlabResponse(**{k: v for k, v in slab_doc.items() if k != "_id"})

@api_router.get("/slabs", response_model=List[SlabResponse])
async def get_slabs(
    status: Optional[str] = None,
    quality: Optional[str] = None,
    limit: int = 100,
    skip: int = 0,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if status:
        query["status"] = status
    if quality:
        query["quality"] = quality
    
    slabs = await db.slabs.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return [SlabResponse(**s) for s in slabs]

@api_router.get("/slabs/count")
async def get_slabs_count(current_user: dict = Depends(get_current_user)):
    total = await db.slabs.count_documents({})
    available = await db.slabs.count_documents({"status": "available"})
    dispatched = await db.slabs.count_documents({"status": "dispatched"})
    return {"total": total, "available": available, "dispatched": dispatched}

@api_router.get("/slabs/{slab_id}", response_model=SlabResponse)
async def get_slab(slab_id: str, current_user: dict = Depends(get_current_user)):
    slab = await db.slabs.find_one({"slab_id": slab_id}, {"_id": 0})
    if not slab:
        raise HTTPException(status_code=404, detail="Slab not found")
    return SlabResponse(**slab)

@api_router.put("/slabs/{slab_id}")
async def update_slab(slab_id: str, slab: SlabCreate, current_user: dict = Depends(get_current_user)):
    existing = await db.slabs.find_one({"slab_id": slab_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Slab not found")
    
    area_sqft = (slab.length * slab.width) / 144
    update_doc = {
        "length": slab.length,
        "width": slab.width,
        "thickness": slab.thickness,
        "area_sqft": round(area_sqft, 2),
        "quality": slab.quality,
        "cutting_date": slab.cutting_date,
        "remarks": slab.remarks or ""
    }
    await db.slabs.update_one({"slab_id": slab_id}, {"$set": update_doc})
    return {"message": "Slab updated successfully"}

@api_router.delete("/slabs/{slab_id}")
async def delete_slab(slab_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "supervisor"]:
        raise HTTPException(status_code=403, detail="Only admin/supervisor can delete slabs")
    
    result = await db.slabs.delete_one({"slab_id": slab_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Slab not found")
    return {"message": "Slab deleted successfully"}

# ==================== DISPATCH ROUTES ====================

@api_router.post("/dispatch", response_model=DispatchResponse, status_code=201)
async def create_dispatch(dispatch: DispatchCreate, current_user: dict = Depends(get_current_user)):
    # Get slab details
    slab = await db.slabs.find_one({"slab_id": dispatch.slab_id}, {"_id": 0})
    if not slab:
        raise HTTPException(status_code=404, detail="Slab not found")
    
    if slab["status"] == "dispatched":
        raise HTTPException(status_code=400, detail="Slab already dispatched")
    
    now = datetime.now(timezone.utc)
    dispatch_doc = {
        "id": str(uuid.uuid4()),
        "slab_id": dispatch.slab_id,
        "slab_details": {
            "length": slab["length"],
            "width": slab["width"],
            "thickness": slab["thickness"],
            "area_sqft": slab["area_sqft"],
            "quality": slab["quality"]
        },
        "vehicle_number": dispatch.vehicle_number.upper(),
        "party_name": dispatch.party_name,
        "loaded_by": dispatch.loaded_by,
        "dispatch_date": now.strftime("%Y-%m-%d"),
        "dispatch_time": now.strftime("%H:%M:%S"),
        "manual_entry": dispatch.manual_entry,
        "created_by": current_user["username"],
        "created_at": now.isoformat()
    }
    await db.dispatches.insert_one(dispatch_doc)
    
    # Update slab status
    await db.slabs.update_one({"slab_id": dispatch.slab_id}, {"$set": {"status": "dispatched"}})
    
    return DispatchResponse(**{k: v for k, v in dispatch_doc.items() if k != "_id"})

@api_router.get("/dispatch", response_model=List[DispatchResponse])
async def get_dispatches(
    date: Optional[str] = None,
    vehicle: Optional[str] = None,
    party: Optional[str] = None,
    limit: int = 100,
    skip: int = 0,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if date:
        query["dispatch_date"] = date
    if vehicle:
        query["vehicle_number"] = vehicle.upper()
    if party:
        query["party_name"] = {"$regex": party, "$options": "i"}
    
    dispatches = await db.dispatches.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return [DispatchResponse(**d) for d in dispatches]

@api_router.get("/dispatch/summary")
async def get_daily_summary(date: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    if not date:
        date = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    dispatches = await db.dispatches.find({"dispatch_date": date}, {"_id": 0}).to_list(10000)
    
    total_slabs = len(dispatches)
    total_sqft = sum(d["slab_details"]["area_sqft"] for d in dispatches)
    
    # Quality breakup
    quality_breakup = {"commercial": {"count": 0, "sqft": 0}, "low_commercial": {"count": 0, "sqft": 0}}
    for d in dispatches:
        q = d["slab_details"]["quality"]
        if q in quality_breakup:
            quality_breakup[q]["count"] += 1
            quality_breakup[q]["sqft"] += d["slab_details"]["area_sqft"]
    
    # Vehicle-wise
    vehicle_map = {}
    for d in dispatches:
        v = d["vehicle_number"]
        if v not in vehicle_map:
            vehicle_map[v] = {"vehicle": v, "count": 0, "sqft": 0}
        vehicle_map[v]["count"] += 1
        vehicle_map[v]["sqft"] += d["slab_details"]["area_sqft"]
    
    # Party-wise
    party_map = {}
    for d in dispatches:
        p = d["party_name"]
        if p not in party_map:
            party_map[p] = {"party": p, "count": 0, "sqft": 0}
        party_map[p]["count"] += 1
        party_map[p]["sqft"] += d["slab_details"]["area_sqft"]
    
    # Manual entries (exceptions)
    manual_entries = len([d for d in dispatches if d.get("manual_entry", False)])
    exceptions = [{"slab_id": d["slab_id"], "reason": "Manual Entry"} for d in dispatches if d.get("manual_entry", False)]
    
    return {
        "date": date,
        "total_slabs": total_slabs,
        "total_sqft": round(total_sqft, 2),
        "quality_breakup": quality_breakup,
        "vehicle_wise": list(vehicle_map.values()),
        "party_wise": list(party_map.values()),
        "manual_entries": manual_entries,
        "exceptions": exceptions
    }

@api_router.get("/dispatch/summary/range")
async def get_summary_range(
    start_date: str,
    end_date: str,
    current_user: dict = Depends(get_current_user)
):
    dispatches = await db.dispatches.find({
        "dispatch_date": {"$gte": start_date, "$lte": end_date}
    }, {"_id": 0}).to_list(100000)
    
    # Daily breakdown
    daily = {}
    for d in dispatches:
        date = d["dispatch_date"]
        if date not in daily:
            daily[date] = {"date": date, "count": 0, "sqft": 0}
        daily[date]["count"] += 1
        daily[date]["sqft"] += d["slab_details"]["area_sqft"]
    
    total_slabs = len(dispatches)
    total_sqft = sum(d["slab_details"]["area_sqft"] for d in dispatches)
    
    return {
        "start_date": start_date,
        "end_date": end_date,
        "total_slabs": total_slabs,
        "total_sqft": round(total_sqft, 2),
        "daily_breakdown": sorted(daily.values(), key=lambda x: x["date"])
    }

# ==================== EXPORT ROUTES ====================

@api_router.get("/export/slabs")
async def export_slabs(
    status: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if status:
        query["status"] = status
    
    slabs = await db.slabs.find(query, {"_id": 0, "qr_code": 0}).to_list(100000)
    return {"data": slabs, "count": len(slabs)}

@api_router.get("/export/dispatches")
async def export_dispatches(
    start_date: str,
    end_date: str,
    current_user: dict = Depends(get_current_user)
):
    dispatches = await db.dispatches.find({
        "dispatch_date": {"$gte": start_date, "$lte": end_date}
    }, {"_id": 0}).to_list(100000)
    
    # Flatten for CSV export
    flat_data = []
    for d in dispatches:
        flat_data.append({
            "dispatch_id": d["id"],
            "slab_id": d["slab_id"],
            "length": d["slab_details"]["length"],
            "width": d["slab_details"]["width"],
            "thickness": d["slab_details"]["thickness"],
            "area_sqft": d["slab_details"]["area_sqft"],
            "quality": d["slab_details"]["quality"],
            "vehicle_number": d["vehicle_number"],
            "party_name": d["party_name"],
            "loaded_by": d["loaded_by"],
            "dispatch_date": d["dispatch_date"],
            "dispatch_time": d["dispatch_time"],
            "manual_entry": d["manual_entry"]
        })
    
    return {"data": flat_data, "count": len(flat_data)}

# ==================== ARCHIVE ROUTES ====================

@api_router.post("/archive/create")
async def create_archive(month: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Only admin can create archives")
    
    # month format: YYYY-MM
    start_date = f"{month}-01"
    year, mon = month.split("-")
    if int(mon) == 12:
        end_date = f"{int(year)+1}-01-01"
    else:
        end_date = f"{year}-{int(mon)+1:02d}-01"
    
    # Get dispatches for the month
    dispatches = await db.dispatches.find({
        "dispatch_date": {"$gte": start_date, "$lt": end_date}
    }, {"_id": 0}).to_list(100000)
    
    # Get slabs that were dispatched
    slab_ids = [d["slab_id"] for d in dispatches]
    slabs = await db.slabs.find({"slab_id": {"$in": slab_ids}}, {"_id": 0}).to_list(100000)
    
    # Create archive document
    archive_doc = {
        "id": str(uuid.uuid4()),
        "month": month,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": current_user["username"],
        "dispatch_count": len(dispatches),
        "slab_count": len(slabs),
        "total_sqft": sum(d["slab_details"]["area_sqft"] for d in dispatches),
        "dispatches": dispatches,
        "slabs": slabs
    }
    
    await db.archives.insert_one(archive_doc)
    
    # Move slabs to archived status
    await db.slabs.update_many({"slab_id": {"$in": slab_ids}}, {"$set": {"status": "archived"}})
    
    return {"message": f"Archive created for {month}", "dispatch_count": len(dispatches), "slab_count": len(slabs)}

@api_router.get("/archive")
async def get_archives(current_user: dict = Depends(get_current_user)):
    archives = await db.archives.find({}, {"_id": 0, "dispatches": 0, "slabs": 0}).sort("month", -1).to_list(100)
    return archives

@api_router.get("/archive/{archive_id}")
async def get_archive_detail(archive_id: str, current_user: dict = Depends(get_current_user)):
    archive = await db.archives.find_one({"id": archive_id}, {"_id": 0})
    if not archive:
        raise HTTPException(status_code=404, detail="Archive not found")
    return archive

# ==================== PARTIES/VEHICLES ROUTES ====================

@api_router.get("/parties")
async def get_parties(current_user: dict = Depends(get_current_user)):
    parties = await db.dispatches.distinct("party_name")
    return parties

@api_router.get("/vehicles")
async def get_vehicles(current_user: dict = Depends(get_current_user)):
    vehicles = await db.dispatches.distinct("vehicle_number")
    return vehicles

# ==================== BULK IMPORT ROUTES ====================

class BulkSlabItem(BaseModel):
    slab_id: str
    length: float
    width: float
    thickness: float
    quality: str
    cutting_date: str
    remarks: Optional[str] = ""

class BulkImportRequest(BaseModel):
    slabs: List[BulkSlabItem]

@api_router.post("/slabs/bulk-import")
async def bulk_import_slabs(request: BulkImportRequest, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "supervisor"]:
        raise HTTPException(status_code=403, detail="Only admin/supervisor can bulk import")
    
    results = {"success": 0, "failed": 0, "errors": []}
    
    for slab in request.slabs:
        try:
            # Check if slab_id already exists
            existing = await db.slabs.find_one({"slab_id": slab.slab_id})
            if existing:
                results["failed"] += 1
                results["errors"].append({"slab_id": slab.slab_id, "error": "Already exists"})
                continue
            
            area_sqft = (slab.length * slab.width) / 144
            qr_code = generate_qr_code(slab.slab_id)
            
            slab_doc = {
                "id": str(uuid.uuid4()),
                "slab_id": slab.slab_id,
                "length": slab.length,
                "width": slab.width,
                "thickness": slab.thickness,
                "area_sqft": round(area_sqft, 2),
                "quality": slab.quality,
                "cutting_date": slab.cutting_date,
                "remarks": slab.remarks or "",
                "qr_code": qr_code,
                "status": "available",
                "created_at": datetime.now(timezone.utc).isoformat(),
                "created_by": current_user["username"]
            }
            await db.slabs.insert_one(slab_doc)
            results["success"] += 1
        except Exception as e:
            results["failed"] += 1
            results["errors"].append({"slab_id": slab.slab_id, "error": str(e)})
    
    return results

# ==================== INVENTORY ANALYTICS ROUTES ====================

@api_router.get("/analytics/inventory")
async def get_inventory_analytics(current_user: dict = Depends(get_current_user)):
    # Get all slabs
    all_slabs = await db.slabs.find({}, {"_id": 0}).to_list(100000)
    
    # Basic counts
    total_slabs = len(all_slabs)
    available_slabs = len([s for s in all_slabs if s["status"] == "available"])
    dispatched_slabs = len([s for s in all_slabs if s["status"] == "dispatched"])
    archived_slabs = len([s for s in all_slabs if s["status"] == "archived"])
    
    # Total area
    total_sqft = sum(s["area_sqft"] for s in all_slabs)
    available_sqft = sum(s["area_sqft"] for s in all_slabs if s["status"] == "available")
    dispatched_sqft = sum(s["area_sqft"] for s in all_slabs if s["status"] == "dispatched")
    
    # Quality distribution
    quality_dist = {
        "commercial": {"count": 0, "sqft": 0},
        "low_commercial": {"count": 0, "sqft": 0}
    }
    for s in all_slabs:
        q = s.get("quality", "commercial")
        if q in quality_dist:
            quality_dist[q]["count"] += 1
            quality_dist[q]["sqft"] += s["area_sqft"]
    
    # Monthly registration trend (last 6 months)
    monthly_registrations = {}
    for s in all_slabs:
        month = s.get("cutting_date", s.get("created_at", ""))[:7]  # YYYY-MM
        if month:
            if month not in monthly_registrations:
                monthly_registrations[month] = {"month": month, "count": 0, "sqft": 0}
            monthly_registrations[month]["count"] += 1
            monthly_registrations[month]["sqft"] += s["area_sqft"]
    
    return {
        "summary": {
            "total_slabs": total_slabs,
            "available_slabs": available_slabs,
            "dispatched_slabs": dispatched_slabs,
            "archived_slabs": archived_slabs,
            "total_sqft": round(total_sqft, 2),
            "available_sqft": round(available_sqft, 2),
            "dispatched_sqft": round(dispatched_sqft, 2)
        },
        "quality_distribution": quality_dist,
        "monthly_trend": sorted(monthly_registrations.values(), key=lambda x: x["month"])[-6:]
    }

@api_router.get("/analytics/dispatch-trend")
async def get_dispatch_trend(days: int = 30, current_user: dict = Depends(get_current_user)):
    # Get dispatches for last N days
    start_date = (datetime.now(timezone.utc) - timedelta(days=days)).strftime("%Y-%m-%d")
    
    dispatches = await db.dispatches.find({
        "dispatch_date": {"$gte": start_date}
    }, {"_id": 0}).to_list(100000)
    
    # Daily breakdown
    daily_data = {}
    for d in dispatches:
        date = d["dispatch_date"]
        if date not in daily_data:
            daily_data[date] = {"date": date, "count": 0, "sqft": 0, "commercial": 0, "low_commercial": 0}
        daily_data[date]["count"] += 1
        daily_data[date]["sqft"] += d["slab_details"]["area_sqft"]
        quality = d["slab_details"]["quality"]
        if quality in ["commercial", "low_commercial"]:
            daily_data[date][quality] += 1
    
    # Top parties
    party_totals = {}
    for d in dispatches:
        party = d["party_name"]
        if party not in party_totals:
            party_totals[party] = {"party": party, "count": 0, "sqft": 0}
        party_totals[party]["count"] += 1
        party_totals[party]["sqft"] += d["slab_details"]["area_sqft"]
    
    top_parties = sorted(party_totals.values(), key=lambda x: x["sqft"], reverse=True)[:10]
    
    # Top vehicles
    vehicle_totals = {}
    for d in dispatches:
        vehicle = d["vehicle_number"]
        if vehicle not in vehicle_totals:
            vehicle_totals[vehicle] = {"vehicle": vehicle, "count": 0, "sqft": 0}
        vehicle_totals[vehicle]["count"] += 1
        vehicle_totals[vehicle]["sqft"] += d["slab_details"]["area_sqft"]
    
    top_vehicles = sorted(vehicle_totals.values(), key=lambda x: x["sqft"], reverse=True)[:10]
    
    return {
        "daily_trend": sorted(daily_data.values(), key=lambda x: x["date"]),
        "top_parties": top_parties,
        "top_vehicles": top_vehicles,
        "total_dispatches": len(dispatches),
        "total_sqft": round(sum(d["slab_details"]["area_sqft"] for d in dispatches), 2)
    }

# ==================== SEED ADMIN ====================

@api_router.post("/seed/admin")
async def seed_admin():
    existing = await db.users.find_one({"username": "admin"})
    if existing:
        return {"message": "Admin already exists"}
    
    admin_doc = {
        "id": str(uuid.uuid4()),
        "username": "admin",
        "password_hash": get_password_hash("admin123"),
        "full_name": "System Administrator",
        "role": "admin",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(admin_doc)
    return {"message": "Admin created", "username": "admin", "password": "admin123"}

@api_router.get("/")
async def root():
    return {"message": "Galaxy Granite Dispatch System API", "version": "1.0.0"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
