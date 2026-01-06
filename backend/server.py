from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Query
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta
import jwt
import bcrypt
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'gpfrance_db')]

# JWT Configuration
SECRET_KEY = os.environ.get('JWT_SECRET', 'gpfrance_secret_key_2025_secure')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_DAYS = 30

# Create the main app
app = FastAPI(title="GP France-Sénégal API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

security = HTTPBearer()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserBase(BaseModel):
    email: EmailStr
    prenom: str
    nom: str
    telephone: str
    pays_residence: str
    adresse: str
    role: str = Field(default="client")  # admin, superviseur, gpfrance, client
    nom_commercial: Optional[str] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    prenom: str
    nom: str
    telephone: str
    pays_residence: str
    adresse: str
    role: str = "client"
    nom_commercial: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str
    remember_me: bool = False

class UserResponse(BaseModel):
    id: str
    email: str
    prenom: str
    nom: str
    telephone: str
    pays_residence: str
    adresse: str
    role: str
    nom_commercial: Optional[str] = None
    is_active: bool
    created_at: datetime
    annonces_count: int = 0
    annonces_remaining: int = 3

class AnnonceCreate(BaseModel):
    prix_kg: int = 10
    date_depart: str
    pays_depart: str
    ville_depart: str
    adresse_depart: str
    date_arrivee: str
    pays_arrivee: str
    ville_arrivee: str
    adresse_arrivee: str

class AnnonceResponse(BaseModel):
    id: str
    user_id: str
    user_prenom: str
    user_nom: str
    user_nom_commercial: Optional[str]
    user_telephone: str
    prix_kg: int
    date_depart: str
    pays_depart: str
    ville_depart: str
    adresse_depart: str
    date_arrivee: str
    pays_arrivee: str
    ville_arrivee: str
    adresse_arrivee: str
    status: str
    views_count: int
    created_at: datetime

class MessageCreate(BaseModel):
    receiver_id: str
    content: str

class MessageResponse(BaseModel):
    id: str
    sender_id: str
    sender_name: str
    receiver_id: str
    receiver_name: str
    content: str
    is_read: bool
    created_at: datetime

class NotificationResponse(BaseModel):
    id: str
    user_id: str
    title: str
    message: str
    type: str
    is_read: bool
    created_at: datetime

class PaymentCreate(BaseModel):
    payment_method: str  # wave, orange_money, stripe
    amount: float = 10.0

class SettingsUpdate(BaseModel):
    wave_api_key: Optional[str] = None
    orange_money_api_key: Optional[str] = None
    stripe_api_key: Optional[str] = None
    payment_amount: float = 10.0
    free_annonces_count: int = 3
    annonces_per_payment: int = 17
    logo_base64: Optional[str] = None
    background_base64: Optional[str] = None

class SignalementCreate(BaseModel):
    reported_user_id: str
    reason: str

# ==================== AUTH HELPERS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(days=ACCESS_TOKEN_EXPIRE_DAYS))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Token invalide")
        
        user = await db.users.find_one({"id": user_id})
        if user is None:
            raise HTTPException(status_code=401, detail="Utilisateur non trouvé")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expiré")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Token invalide")

# ==================== COUNTRIES & CITIES DATA ====================

COUNTRIES_CITIES = {
    "Sénégal": ["Dakar", "Thiès", "Saint-Louis", "Ziguinchor", "Kaolack", "Mbour", "Rufisque", "Touba", "Diourbel", "Tambacounda"],
    "France": ["Paris", "Lyon", "Marseille", "Toulouse", "Nice", "Nantes", "Strasbourg", "Montpellier", "Bordeaux", "Lille"],
    "Belgique": ["Bruxelles", "Anvers", "Gand", "Charleroi", "Liège", "Bruges", "Namur", "Louvain"],
    "Allemagne": ["Berlin", "Munich", "Francfort", "Hambourg", "Cologne", "Düsseldorf", "Stuttgart", "Dortmund"],
    "Espagne": ["Madrid", "Barcelone", "Valence", "Séville", "Bilbao", "Malaga", "Saragosse"],
    "Italie": ["Rome", "Milan", "Naples", "Turin", "Florence", "Venise", "Bologne", "Gênes"],
    "Royaume-Uni": ["Londres", "Manchester", "Birmingham", "Glasgow", "Liverpool", "Leeds", "Bristol"],
    "Pays-Bas": ["Amsterdam", "Rotterdam", "La Haye", "Utrecht", "Eindhoven", "Groningue"],
    "Suisse": ["Genève", "Zurich", "Bâle", "Berne", "Lausanne", "Lucerne"],
    "Portugal": ["Lisbonne", "Porto", "Braga", "Coimbra", "Faro"],
}

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register")
async def register(user: UserCreate):
    # Check for duplicate email
    existing = await db.users.find_one({"email": user.email})
    if existing:
        raise HTTPException(status_code=400, detail="Cet email est déjà utilisé")
    
    # Validate password
    if len(user.password) < 8:
        raise HTTPException(status_code=400, detail="Le mot de passe doit contenir au moins 8 caractères")
    
    user_id = str(uuid.uuid4())
    user_dict = {
        "id": user_id,
        "email": user.email,
        "password_hash": hash_password(user.password),
        "prenom": user.prenom,
        "nom": user.nom,
        "telephone": user.telephone,
        "pays_residence": user.pays_residence,
        "adresse": user.adresse,
        "role": user.role,
        "nom_commercial": user.nom_commercial,
        "is_active": True,
        "created_at": datetime.utcnow(),
        "annonces_count": 0,
        "annonces_remaining": 3,
        "favorites": [],
        "payment_history": []
    }
    
    await db.users.insert_one(user_dict)
    
    # Create welcome notification
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "title": "Bienvenue sur GP France-Sénégal !",
        "message": f"Bienvenue {user.prenom} ! Votre compte a été créé avec succès.",
        "type": "welcome",
        "is_read": False,
        "created_at": datetime.utcnow()
    })
    
    token = create_access_token({"sub": user_id, "role": user.role})
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user_id,
            "email": user.email,
            "prenom": user.prenom,
            "nom": user.nom,
            "role": user.role,
            "nom_commercial": user.nom_commercial,
            "telephone": user.telephone,
            "pays_residence": user.pays_residence,
            "adresse": user.adresse,
            "annonces_remaining": 3
        }
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user:
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect")
    
    if not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect")
    
    if not user.get("is_active", True):
        raise HTTPException(status_code=401, detail="Compte désactivé")
    
    expire_days = 30 if credentials.remember_me else 1
    token = create_access_token(
        {"sub": user["id"], "role": user["role"]},
        expires_delta=timedelta(days=expire_days)
    )
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "email": user["email"],
            "prenom": user["prenom"],
            "nom": user["nom"],
            "role": user["role"],
            "nom_commercial": user.get("nom_commercial"),
            "telephone": user["telephone"],
            "pays_residence": user["pays_residence"],
            "adresse": user["adresse"],
            "annonces_remaining": user.get("annonces_remaining", 3)
        }
    }

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "id": current_user["id"],
        "email": current_user["email"],
        "prenom": current_user["prenom"],
        "nom": current_user["nom"],
        "role": current_user["role"],
        "nom_commercial": current_user.get("nom_commercial"),
        "telephone": current_user["telephone"],
        "pays_residence": current_user["pays_residence"],
        "adresse": current_user["adresse"],
        "annonces_remaining": current_user.get("annonces_remaining", 3),
        "annonces_count": current_user.get("annonces_count", 0),
        "favorites": current_user.get("favorites", [])
    }

@api_router.put("/auth/change-password")
async def change_password(
    old_password: str,
    new_password: str,
    current_user: dict = Depends(get_current_user)
):
    if not verify_password(old_password, current_user["password_hash"]):
        raise HTTPException(status_code=400, detail="Mot de passe actuel incorrect")
    
    if len(new_password) < 8:
        raise HTTPException(status_code=400, detail="Le nouveau mot de passe doit contenir au moins 8 caractères")
    
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"password_hash": hash_password(new_password)}}
    )
    
    return {"message": "Mot de passe modifié avec succès"}

# ==================== COUNTRIES/CITIES ROUTES ====================

@api_router.get("/countries")
async def get_countries():
    return {"countries": list(COUNTRIES_CITIES.keys())}

@api_router.get("/cities/{country}")
async def get_cities(country: str):
    if country not in COUNTRIES_CITIES:
        raise HTTPException(status_code=404, detail="Pays non trouvé")
    return {"cities": COUNTRIES_CITIES[country]}

# ==================== ANNONCES ROUTES ====================

@api_router.post("/annonces")
async def create_annonce(annonce: AnnonceCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["gpfrance", "admin"]:
        raise HTTPException(status_code=403, detail="Seuls les GP France peuvent créer des annonces")
    
    annonces_remaining = current_user.get("annonces_remaining", 3)
    if annonces_remaining <= 0:
        raise HTTPException(status_code=402, detail="Vous devez payer pour publier plus d'annonces")
    
    annonce_id = str(uuid.uuid4())
    annonce_dict = {
        "id": annonce_id,
        "user_id": current_user["id"],
        "user_prenom": current_user["prenom"],
        "user_nom": current_user["nom"],
        "user_nom_commercial": current_user.get("nom_commercial"),
        "user_telephone": current_user["telephone"],
        **annonce.dict(),
        "status": "active",
        "views_count": 0,
        "created_at": datetime.utcnow()
    }
    
    await db.annonces.insert_one(annonce_dict)
    
    # Update user annonces count
    new_remaining = annonces_remaining - 1
    new_count = current_user.get("annonces_count", 0) + 1
    
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"annonces_remaining": new_remaining, "annonces_count": new_count}}
    )
    
    # Create notification if 5 annonces remaining
    if new_remaining == 5:
        await db.notifications.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": current_user["id"],
            "title": "Rappel de paiement",
            "message": f"Il vous reste {new_remaining} annonces gratuites. Pensez à recharger votre compte !",
            "type": "payment_reminder",
            "is_read": False,
            "created_at": datetime.utcnow()
        })
    
    # Notify all clients about new annonce
    clients = await db.users.find({"role": "client"}).to_list(1000)
    for client in clients:
        await db.notifications.insert_one({
            "id": str(uuid.uuid4()),
            "user_id": client["id"],
            "title": "Nouvelle annonce",
            "message": f"Nouveau GP disponible: {annonce.pays_depart} → {annonce.pays_arrivee}",
            "type": "new_annonce",
            "is_read": False,
            "created_at": datetime.utcnow(),
            "annonce_id": annonce_id
        })
    
    return {"message": "Annonce créée avec succès", "annonce": annonce_dict, "annonces_remaining": new_remaining}

@api_router.get("/annonces")
async def get_annonces(
    pays_depart: Optional[str] = None,
    pays_arrivee: Optional[str] = None,
    date_depart: Optional[str] = None,
    status: str = "active"
):
    query = {"status": status}
    if pays_depart:
        query["pays_depart"] = pays_depart
    if pays_arrivee:
        query["pays_arrivee"] = pays_arrivee
    if date_depart:
        query["date_depart"] = {"$gte": date_depart}
    
    annonces = await db.annonces.find(query).sort("date_depart", 1).to_list(1000)
    return {"annonces": annonces}

@api_router.get("/annonces/{annonce_id}")
async def get_annonce(annonce_id: str):
    annonce = await db.annonces.find_one({"id": annonce_id})
    if not annonce:
        raise HTTPException(status_code=404, detail="Annonce non trouvée")
    
    # Increment views
    await db.annonces.update_one(
        {"id": annonce_id},
        {"$inc": {"views_count": 1}}
    )
    
    return annonce

@api_router.get("/my-annonces")
async def get_my_annonces(current_user: dict = Depends(get_current_user)):
    annonces = await db.annonces.find({"user_id": current_user["id"]}).sort("created_at", -1).to_list(1000)
    return {"annonces": annonces}

@api_router.put("/annonces/{annonce_id}")
async def update_annonce(annonce_id: str, annonce: AnnonceCreate, current_user: dict = Depends(get_current_user)):
    existing = await db.annonces.find_one({"id": annonce_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Annonce non trouvée")
    
    if existing["user_id"] != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Non autorisé")
    
    await db.annonces.update_one(
        {"id": annonce_id},
        {"$set": annonce.dict()}
    )
    
    return {"message": "Annonce modifiée avec succès"}

@api_router.delete("/annonces/{annonce_id}")
async def delete_annonce(annonce_id: str, current_user: dict = Depends(get_current_user)):
    existing = await db.annonces.find_one({"id": annonce_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Annonce non trouvée")
    
    if existing["user_id"] != current_user["id"] and current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Non autorisé")
    
    await db.annonces.delete_one({"id": annonce_id})
    
    return {"message": "Annonce supprimée avec succès"}

# ==================== ADMIN: VALIDATE/CANCEL ANNONCES ====================

@api_router.put("/admin/annonces/{annonce_id}/status")
async def update_annonce_status(annonce_id: str, status: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "superviseur"]:
        raise HTTPException(status_code=403, detail="Non autorisé")
    
    if status not in ["active", "pending", "cancelled"]:
        raise HTTPException(status_code=400, detail="Status invalide")
    
    await db.annonces.update_one(
        {"id": annonce_id},
        {"$set": {"status": status}}
    )
    
    return {"message": f"Annonce {status}"}

# ==================== MESSAGES ROUTES ====================

@api_router.post("/messages")
async def send_message(message: MessageCreate, current_user: dict = Depends(get_current_user)):
    receiver = await db.users.find_one({"id": message.receiver_id})
    if not receiver:
        raise HTTPException(status_code=404, detail="Destinataire non trouvé")
    
    message_id = str(uuid.uuid4())
    message_dict = {
        "id": message_id,
        "sender_id": current_user["id"],
        "sender_name": f"{current_user['prenom']} {current_user['nom']}",
        "receiver_id": message.receiver_id,
        "receiver_name": f"{receiver['prenom']} {receiver['nom']}",
        "content": message.content,
        "is_read": False,
        "created_at": datetime.utcnow()
    }
    
    await db.messages.insert_one(message_dict)
    
    # Create notification for receiver
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": message.receiver_id,
        "title": "Nouveau message",
        "message": f"Message de {current_user['prenom']} {current_user['nom']}",
        "type": "message",
        "is_read": False,
        "created_at": datetime.utcnow()
    })
    
    return {"message": "Message envoyé", "data": message_dict}

@api_router.get("/messages")
async def get_messages(current_user: dict = Depends(get_current_user)):
    messages = await db.messages.find({
        "$or": [
            {"sender_id": current_user["id"]},
            {"receiver_id": current_user["id"]}
        ]
    }).sort("created_at", -1).to_list(1000)
    
    return {"messages": messages}

@api_router.get("/messages/conversation/{user_id}")
async def get_conversation(user_id: str, current_user: dict = Depends(get_current_user)):
    messages = await db.messages.find({
        "$or": [
            {"sender_id": current_user["id"], "receiver_id": user_id},
            {"sender_id": user_id, "receiver_id": current_user["id"]}
        ]
    }).sort("created_at", 1).to_list(1000)
    
    # Mark as read
    await db.messages.update_many(
        {"sender_id": user_id, "receiver_id": current_user["id"], "is_read": False},
        {"$set": {"is_read": True}}
    )
    
    return {"messages": messages}

@api_router.get("/messages/contacts")
async def get_contacts(current_user: dict = Depends(get_current_user)):
    # Get unique contacts from messages
    pipeline = [
        {"$match": {"$or": [{"sender_id": current_user["id"]}, {"receiver_id": current_user["id"]}]}},
        {"$sort": {"created_at": -1}},
        {"$group": {
            "_id": {"$cond": [{"$eq": ["$sender_id", current_user["id"]]}, "$receiver_id", "$sender_id"]},
            "last_message": {"$first": "$content"},
            "last_date": {"$first": "$created_at"},
            "unread_count": {"$sum": {"$cond": [
                {"$and": [{"$eq": ["$receiver_id", current_user["id"]]}, {"$eq": ["$is_read", False]}]}, 1, 0
            ]}}
        }}
    ]
    
    contacts_data = await db.messages.aggregate(pipeline).to_list(1000)
    
    contacts = []
    for c in contacts_data:
        user = await db.users.find_one({"id": c["_id"]})
        if user:
            contacts.append({
                "id": user["id"],
                "name": f"{user['prenom']} {user['nom']}",
                "role": user["role"],
                "last_message": c["last_message"],
                "last_date": c["last_date"],
                "unread_count": c["unread_count"]
            })
    
    return {"contacts": contacts}

# ==================== NOTIFICATIONS ROUTES ====================

@api_router.get("/notifications")
async def get_notifications(current_user: dict = Depends(get_current_user)):
    notifications = await db.notifications.find(
        {"user_id": current_user["id"]}
    ).sort("created_at", -1).to_list(100)
    
    return {"notifications": notifications}

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    await db.notifications.update_one(
        {"id": notification_id, "user_id": current_user["id"]},
        {"$set": {"is_read": True}}
    )
    return {"message": "Notification marquée comme lue"}

@api_router.put("/notifications/read-all")
async def mark_all_read(current_user: dict = Depends(get_current_user)):
    await db.notifications.update_many(
        {"user_id": current_user["id"], "is_read": False},
        {"$set": {"is_read": True}}
    )
    return {"message": "Toutes les notifications marquées comme lues"}

# ==================== PAYMENTS ROUTES (MOCK) ====================

@api_router.post("/payments")
async def create_payment(payment: PaymentCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "gpfrance":
        raise HTTPException(status_code=403, detail="Seuls les GP France peuvent effectuer des paiements")
    
    # Get settings
    settings = await db.settings.find_one({"id": "global"})
    amount = settings.get("payment_amount", 10.0) if settings else 10.0
    annonces_per_payment = settings.get("annonces_per_payment", 17) if settings else 17
    
    # Mock payment processing
    payment_id = str(uuid.uuid4())
    payment_dict = {
        "id": payment_id,
        "user_id": current_user["id"],
        "amount": amount,
        "currency": "EUR",
        "payment_method": payment.payment_method,
        "status": "completed",  # Mock - always successful
        "created_at": datetime.utcnow()
    }
    
    await db.payments.insert_one(payment_dict)
    
    # Add annonces to user
    current_remaining = current_user.get("annonces_remaining", 0)
    new_remaining = current_remaining + annonces_per_payment
    
    await db.users.update_one(
        {"id": current_user["id"]},
        {
            "$set": {"annonces_remaining": new_remaining},
            "$push": {"payment_history": payment_dict}
        }
    )
    
    # Create notification
    await db.notifications.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "title": "Paiement réussi",
        "message": f"Votre paiement de {amount}€ a été accepté. Vous avez maintenant {new_remaining} annonces disponibles.",
        "type": "payment_success",
        "is_read": False,
        "created_at": datetime.utcnow()
    })
    
    return {
        "message": "Paiement effectué avec succès (MODE TEST)",
        "payment": payment_dict,
        "annonces_remaining": new_remaining
    }

@api_router.get("/payments")
async def get_payments(current_user: dict = Depends(get_current_user)):
    if current_user["role"] == "admin":
        payments = await db.payments.find().sort("created_at", -1).to_list(1000)
    else:
        payments = await db.payments.find({"user_id": current_user["id"]}).sort("created_at", -1).to_list(1000)
    
    return {"payments": payments}

# ==================== FAVORITES ROUTES ====================

@api_router.post("/favorites/{gp_id}")
async def add_favorite(gp_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "client":
        raise HTTPException(status_code=403, detail="Seuls les clients peuvent ajouter des favoris")
    
    favorites = current_user.get("favorites", [])
    if gp_id not in favorites:
        favorites.append(gp_id)
        await db.users.update_one(
            {"id": current_user["id"]},
            {"$set": {"favorites": favorites}}
        )
    
    return {"message": "GP ajouté aux favoris", "favorites": favorites}

@api_router.delete("/favorites/{gp_id}")
async def remove_favorite(gp_id: str, current_user: dict = Depends(get_current_user)):
    favorites = current_user.get("favorites", [])
    if gp_id in favorites:
        favorites.remove(gp_id)
        await db.users.update_one(
            {"id": current_user["id"]},
            {"$set": {"favorites": favorites}}
        )
    
    return {"message": "GP retiré des favoris", "favorites": favorites}

@api_router.get("/favorites")
async def get_favorites(current_user: dict = Depends(get_current_user)):
    favorites = current_user.get("favorites", [])
    gps = await db.users.find({"id": {"$in": favorites}}).to_list(1000)
    
    return {"favorites": [{
        "id": gp["id"],
        "prenom": gp["prenom"],
        "nom": gp["nom"],
        "nom_commercial": gp.get("nom_commercial"),
        "telephone": gp["telephone"]
    } for gp in gps]}

# ==================== SIGNALEMENTS ROUTES ====================

@api_router.post("/signalements")
async def create_signalement(signalement: SignalementCreate, current_user: dict = Depends(get_current_user)):
    signalement_id = str(uuid.uuid4())
    signalement_dict = {
        "id": signalement_id,
        "reporter_id": current_user["id"],
        "reporter_name": f"{current_user['prenom']} {current_user['nom']}",
        "reported_user_id": signalement.reported_user_id,
        "reason": signalement.reason,
        "status": "pending",
        "created_at": datetime.utcnow()
    }
    
    await db.signalements.insert_one(signalement_dict)
    
    return {"message": "Signalement envoyé", "signalement": signalement_dict}

# ==================== ADMIN ROUTES ====================

@api_router.get("/admin/users")
async def get_all_users(
    role: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] not in ["admin", "superviseur"]:
        raise HTTPException(status_code=403, detail="Non autorisé")
    
    query = {}
    if role:
        query["role"] = role
    
    users = await db.users.find(query).to_list(1000)
    return {"users": [{
        "id": u["id"],
        "email": u["email"],
        "prenom": u["prenom"],
        "nom": u["nom"],
        "role": u["role"],
        "telephone": u["telephone"],
        "is_active": u.get("is_active", True),
        "created_at": u["created_at"],
        "annonces_count": u.get("annonces_count", 0)
    } for u in users]}

@api_router.post("/admin/users")
async def admin_create_user(user: UserCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Seuls les administrateurs peuvent créer des utilisateurs")
    
    existing = await db.users.find_one({"email": user.email})
    if existing:
        raise HTTPException(status_code=400, detail="Cet email est déjà utilisé")
    
    user_id = str(uuid.uuid4())
    user_dict = {
        "id": user_id,
        "email": user.email,
        "password_hash": hash_password(user.password),
        "prenom": user.prenom,
        "nom": user.nom,
        "telephone": user.telephone,
        "pays_residence": user.pays_residence,
        "adresse": user.adresse,
        "role": user.role,
        "nom_commercial": user.nom_commercial,
        "is_active": True,
        "created_at": datetime.utcnow(),
        "annonces_count": 0,
        "annonces_remaining": 3 if user.role == "gpfrance" else 0,
        "favorites": [],
        "payment_history": []
    }
    
    await db.users.insert_one(user_dict)
    
    return {"message": "Utilisateur créé avec succès", "user_id": user_id}

@api_router.put("/admin/users/{user_id}/toggle-active")
async def toggle_user_active(user_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Non autorisé")
    
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    
    new_status = not user.get("is_active", True)
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"is_active": new_status}}
    )
    
    return {"message": f"Utilisateur {'activé' if new_status else 'désactivé'}", "is_active": new_status}

@api_router.get("/admin/stats")
async def get_stats(current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "superviseur"]:
        raise HTTPException(status_code=403, detail="Non autorisé")
    
    total_users = await db.users.count_documents({})
    total_clients = await db.users.count_documents({"role": "client"})
    total_gps = await db.users.count_documents({"role": "gpfrance"})
    total_annonces = await db.annonces.count_documents({})
    active_annonces = await db.annonces.count_documents({"status": "active"})
    total_payments = await db.payments.count_documents({})
    total_messages = await db.messages.count_documents({})
    
    # Payment stats
    payments = await db.payments.find().to_list(1000)
    total_revenue = sum(p.get("amount", 0) for p in payments)
    
    return {
        "total_users": total_users,
        "total_clients": total_clients,
        "total_gps": total_gps,
        "total_annonces": total_annonces,
        "active_annonces": active_annonces,
        "total_payments": total_payments,
        "total_revenue": total_revenue,
        "total_messages": total_messages
    }

@api_router.get("/admin/signalements")
async def get_signalements(current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "superviseur"]:
        raise HTTPException(status_code=403, detail="Non autorisé")
    
    signalements = await db.signalements.find().sort("created_at", -1).to_list(1000)
    return {"signalements": signalements}

# ==================== SETTINGS ROUTES ====================

@api_router.get("/settings")
async def get_settings(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Non autorisé")
    
    settings = await db.settings.find_one({"id": "global"})
    if not settings:
        settings = {
            "id": "global",
            "wave_api_key": "",
            "orange_money_api_key": "",
            "stripe_api_key": "",
            "payment_amount": 10.0,
            "free_annonces_count": 3,
            "annonces_per_payment": 17,
            "logo_base64": "",
            "background_base64": ""
        }
        await db.settings.insert_one(settings)
    
    return settings

@api_router.put("/settings")
async def update_settings(settings_update: SettingsUpdate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Non autorisé")
    
    update_data = {k: v for k, v in settings_update.dict().items() if v is not None}
    
    await db.settings.update_one(
        {"id": "global"},
        {"$set": update_data},
        upsert=True
    )
    
    return {"message": "Paramètres mis à jour avec succès"}

@api_router.post("/settings/upload-image")
async def upload_image(
    image_type: str = Query(..., description="logo or background"),
    current_user: dict = Depends(get_current_user),
    file: UploadFile = File(...)
):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Non autorisé")
    
    if image_type not in ["logo", "background"]:
        raise HTTPException(status_code=400, detail="Type d'image invalide")
    
    contents = await file.read()
    base64_image = base64.b64encode(contents).decode('utf-8')
    
    field_name = f"{image_type}_base64"
    await db.settings.update_one(
        {"id": "global"},
        {"$set": {field_name: f"data:image/png;base64,{base64_image}"}},
        upsert=True
    )
    
    return {"message": f"{image_type} mis à jour avec succès"}

# ==================== PROMOTIONS ROUTES ====================

@api_router.get("/promotions")
async def get_promotions():
    promotions = await db.promotions.find({"is_active": True}).sort("created_at", -1).to_list(100)
    return {"promotions": promotions}

@api_router.post("/promotions")
async def create_promotion(
    title: str,
    message: str,
    image_base64: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Non autorisé")
    
    promo_id = str(uuid.uuid4())
    promo_dict = {
        "id": promo_id,
        "title": title,
        "message": message,
        "image_base64": image_base64,
        "is_active": True,
        "created_at": datetime.utcnow()
    }
    
    await db.promotions.insert_one(promo_dict)
    
    return {"message": "Promotion créée", "promotion": promo_dict}

@api_router.put("/promotions/{promo_id}")
async def update_promotion(
    promo_id: str,
    title: Optional[str] = None,
    message: Optional[str] = None,
    is_active: Optional[bool] = None,
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Non autorisé")
    
    update_data = {}
    if title is not None:
        update_data["title"] = title
    if message is not None:
        update_data["message"] = message
    if is_active is not None:
        update_data["is_active"] = is_active
    
    await db.promotions.update_one({"id": promo_id}, {"$set": update_data})
    
    return {"message": "Promotion mise à jour"}

# ==================== INIT TEST ACCOUNTS ====================

@api_router.post("/init-test-accounts")
async def init_test_accounts():
    test_accounts = [
        {
            "email": "admin@gpfrance.fr",
            "password": "Admin123!",
            "prenom": "Admin",
            "nom": "SYSTEM",
            "role": "admin",
            "telephone": "+33612345678",
            "pays_residence": "France",
            "adresse": "Paris"
        },
        {
            "email": "superviseur@gpfrance.fr",
            "password": "Super123!",
            "prenom": "Pierre",
            "nom": "DUPONT",
            "role": "superviseur",
            "telephone": "+33623456789",
            "pays_residence": "France",
            "adresse": "Lyon"
        },
        {
            "email": "gp@gpfrance.fr",
            "password": "Gp123456!",
            "prenom": "Khadija",
            "nom": "SECK",
            "nom_commercial": "XELCOM GP",
            "role": "gpfrance",
            "telephone": "+221772184767",
            "pays_residence": "Sénégal",
            "adresse": "Dakar"
        },
        {
            "email": "client@gpfrance.fr",
            "password": "Client123!",
            "prenom": "Mouhamed",
            "nom": "GUEYE",
            "role": "client",
            "telephone": "+221771234567",
            "pays_residence": "Sénégal",
            "adresse": "Villa 77 Rue 6 Medina"
        }
    ]
    
    created = []
    for account in test_accounts:
        existing = await db.users.find_one({"email": account["email"]})
        if not existing:
            user_id = str(uuid.uuid4())
            user_dict = {
                "id": user_id,
                "email": account["email"],
                "password_hash": hash_password(account["password"]),
                "prenom": account["prenom"],
                "nom": account["nom"],
                "telephone": account["telephone"],
                "pays_residence": account["pays_residence"],
                "adresse": account["adresse"],
                "role": account["role"],
                "nom_commercial": account.get("nom_commercial"),
                "is_active": True,
                "created_at": datetime.utcnow(),
                "annonces_count": 0,
                "annonces_remaining": 3 if account["role"] == "gpfrance" else 0,
                "favorites": [],
                "payment_history": []
            }
            await db.users.insert_one(user_dict)
            created.append(account["email"])
    
    return {"message": "Comptes test créés", "created": created}

# ==================== ROOT ====================

@api_router.get("/")
async def root():
    return {"message": "GP France-Sénégal API", "version": "1.0.0"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    # Initialize test accounts on startup
    await init_test_accounts()
    logger.info("GP France-Sénégal API started")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
