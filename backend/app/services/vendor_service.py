import logging
import uuid
from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, and_
from sqlalchemy.orm import selectinload

from app.models.vendor import VendorCategory, Vendor, VendorService, VendorAvailability
from app.schemas.vendor import (
    VendorRead,
    VendorDetailRead,
    VendorCategoryRead,
    VendorServiceRead,
    VendorSearchRequest,
    RankedVendorResult,
    VendorRecommendationRequest,
    VendorRecommendationResponse,
)

logger = logging.getLogger(__name__)

EVENT_CATEGORY_PRIORITIES = {
    "hackathon": ["audio-visual-staging", "catering", "photography", "furniture-rental", "security"],
    "wedding": ["catering", "decoration", "photography", "videography", "dj-sound", "transportation"],
    "corporate": ["audio-visual-staging", "catering", "photography", "transportation", "security"],
    "birthday": ["dj-sound", "decoration", "catering", "photography"],
    "conference": ["audio-visual-staging", "catering", "photography", "furniture-rental"],
    "exhibition": ["audio-visual-staging", "furniture-rental", "security", "catering"],
    "cultural": ["decoration", "dj-sound", "catering", "photography", "transportation"],
}

INITIAL_CATEGORIES = [
    {"name": "Catering & Banquets", "slug": "catering", "description": "Authentic regional, live feast counters and royal buffet dining", "icon": "Utensils"},
    {"name": "Decoration & Mandap", "slug": "decoration", "description": "Floral styling, Mandap architecture, fairy light canopies and staging", "icon": "Palette"},
    {"name": "Photography & Media", "slug": "photography", "description": "Candid photojournalism, 4K video teasers and aerial drone coverage", "icon": "Camera"},
    {"name": "DJ, Sound & Lighting", "slug": "dj-sound", "description": "High-powered PA consoles, moving head lasers and celebrity emcees", "icon": "Music"},
    {"name": "Audio-Visual & Tech", "slug": "audio-visual-staging", "description": "High-density mesh Wi-Fi, LED video walls and conference A/V production", "icon": "Tv"},
    {"name": "Security & Marshals", "slug": "security", "description": "Trained event bouncers, crowd marshals and executive VIP escorts", "icon": "ShieldCheck"},
    {"name": "Fleet & Transportation", "slug": "transportation", "description": "Luxury bridal cars, corporate shuttles and guest coach transfers", "icon": "Car"},
    {"name": "Furniture & Staging", "slug": "furniture-rental", "description": "Chesterfield velvet lounges, banquet round tables and stage risers", "icon": "Armchair"},
]

INITIAL_VENDORS = [
    {
        "name": "Shreeji Royal Rajputana Banquets & Catering",
        "slug": "shreeji-royal-catering",
        "category_slug": "catering",
        "description": "Indore's premier heritage caterers specializing in Malwi, Rajasthani royal feasts, and live chaat counters for up to 2,000 guests.",
        "city": "Indore",
        "address": "56 Dukan Area, New Palasia, Indore, MP",
        "service_area": "Madhya Pradesh & Central India",
        "pricing_model": "PER_PERSON",
        "base_price": 750.0,
        "rating": 4.9,
        "reviews_count": 142,
        "images": [
            "https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80"
        ],
        "contact_email": "reservations@shreejicatering.in",
        "contact_phone": "+91 98260 11223",
        "services": [
            {"name": "Traditional Malwi & Rajasthani Thali", "price": 650.0, "pricing_unit": "per person", "description": "Dal Bafla, Churma, Gatte ki Sabzi, Kadhi, 4 dessert courses"},
            {"name": "Royal Multi-Cuisine Live Feast", "price": 1250.0, "pricing_unit": "per person", "description": "Live Italian pasta counter, Dim sum bar, Mughlai breads, and Royal Kulfi station"},
            {"name": "VIP Plated Dinner Experience", "price": 2100.0, "pricing_unit": "per person", "description": "Silver-service fine dining with personalized menus and customized mocktails"}
        ]
    },
    {
        "name": "Indore FiberTech & AV Production",
        "slug": "indore-fibertech-av",
        "category_slug": "audio-visual-staging",
        "description": "High-density enterprise connectivity, 1 Gbps redundant fiber failover, dual 4K LED video walls, and sound engineering for hackathons & summits.",
        "city": "Indore",
        "address": "Crystal IT Park, Ring Road, Indore, MP",
        "service_area": "Central India & Western Metros",
        "pricing_model": "FIXED_PACKAGE",
        "base_price": 45000.0,
        "rating": 5.0,
        "reviews_count": 89,
        "images": [
            "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=800&q=80"
        ],
        "contact_email": "events@indorefibertech.com",
        "contact_phone": "+91 98265 99881",
        "services": [
            {"name": "Hackathon 24/7 Gigabit Mesh Wi-Fi", "price": 35000.0, "pricing_unit": "per event", "description": "Supports 500+ concurrent active laptops with traffic shaping & zero packet drop"},
            {"name": "Dual P2.5 4K Indoor LED Video Walls", "price": 45000.0, "pricing_unit": "per day", "description": "16x9 ft ultra-bright video display walls with HDMI switcher & operator"},
            {"name": "Full Hackathon Tech Staging Bundle", "price": 75000.0, "pricing_unit": "per event", "description": "Mesh Wi-Fi + LED Screens + Power distribution strips for 200 developers + backup generator"}
        ]
    },
    {
        "name": "Malwa Heritage Mandap & Floral Decorators",
        "slug": "malwa-heritage-decor",
        "category_slug": "decoration",
        "description": "Award-winning wedding stylists delivering fragrant fresh tuberose (rajnigandha), marigold canopies, and Vedic carved mandap pavilions.",
        "city": "Indore",
        "address": "Bicholi Mardana Road, Indore, MP",
        "service_area": "Indore, Ujjain, Bhopal, Gwalior",
        "pricing_model": "FIXED_PACKAGE",
        "base_price": 60000.0,
        "rating": 4.9,
        "reviews_count": 118,
        "images": [
            "https://images.unsplash.com/photo-1519225424988-51841e57c6b9?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=800&q=80"
        ],
        "contact_email": "decor@malwaheritage.in",
        "contact_phone": "+91 94250 44332",
        "services": [
            {"name": "Vedic Temple Mandap with Fresh Florals", "price": 85000.0, "pricing_unit": "per event", "description": "Carved pillars, havan kund setup, brass lamps, and cascading marigold garlands"},
            {"name": "Royal Rajwada Theme Staging & Fairy Lights", "price": 140000.0, "pricing_unit": "per event", "description": "Palatial fabric drapes, illuminated entry tunnel, and royal sofa seating for couples"},
            {"name": "Minimalist Botanical Chic Reception Decor", "price": 55000.0, "pricing_unit": "per event", "description": "Eucalyptus greens, white roses, Edison bulbs, and wooden backdrop"}
        ]
    },
    {
        "name": "PixelCraft Studios & Aerial Cinematography",
        "slug": "pixelcraft-studios-bhopal",
        "category_slug": "photography",
        "description": "Bhopal-based cinematic storytellers with DJI Inspire 4K drones, Sony FX3 cinema cameras, and same-day highlight reel delivery.",
        "city": "Bhopal",
        "address": "Arera Colony, Bhopal, MP",
        "service_area": "Pan-India",
        "pricing_model": "FIXED_PACKAGE",
        "base_price": 40000.0,
        "rating": 4.8,
        "reviews_count": 96,
        "images": [
            "https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1606800052052-a08af7148866?auto=format&fit=crop&w=800&q=80"
        ],
        "contact_email": "hello@pixelcraftstudios.in",
        "contact_phone": "+91 97555 88210",
        "services": [
            {"name": "Tech Event Photo & Video Reel", "price": 30000.0, "pricing_unit": "per day", "description": "Keynote speaker photojournalism, team pitch recaps, and 60-sec social video"},
            {"name": "Signature Wedding Cinematography Package", "price": 95000.0, "pricing_unit": "per event", "description": "2 Traditional cameras, 2 candid photographers, 1 drone pilot + full 20-min film"},
            {"name": "Live Streaming & Multi-Cam Studio", "price": 40000.0, "pricing_unit": "per day", "description": "3-Camera switcher setup streaming directly to YouTube Live and corporate zoom"}
        ]
    },
    {
        "name": "DJ Shadow Beats & Laser Sound Production",
        "slug": "dj-shadow-beats",
        "category_slug": "dj-sound",
        "description": "High-voltage acoustic experiences featuring JBL Line Array speakers, Pioneer DJ consoles, moving beam lasers, and haze machines.",
        "city": "Indore",
        "address": "Vijay Nagar, AB Road, Indore, MP",
        "service_area": "Madhya Pradesh & Mumbai",
        "pricing_model": "PER_HOUR",
        "base_price": 8000.0,
        "rating": 4.9,
        "reviews_count": 165,
        "images": [
            "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80"
        ],
        "contact_email": "booking@shadowbeats.in",
        "contact_phone": "+91 98270 33441",
        "services": [
            {"name": "Sangeet & Wedding Party Package", "price": 35000.0, "pricing_unit": "per event", "description": "4-Hour live DJ set, Dhol players, intelligent laser show, and low-fog dry ice machine"},
            {"name": "Corporate Audio & Atmosphere Sound", "price": 25000.0, "pricing_unit": "per event", "description": "Speech amplification, podium wireless mics, and walk-up fanfare music"},
            {"name": "Club Night / Hackathon Midnight Beats", "price": 30000.0, "pricing_unit": "per event", "description": "Deep house & EDM midnight set to keep hackathon participants energized"}
        ]
    },
    {
        "name": "Falcon Elite Event Security & VIP Bouncers",
        "slug": "falcon-elite-security",
        "category_slug": "security",
        "description": "Licensed and vetted security marshals, metal detector gates, baggage screening scanners, and executive protection officers.",
        "city": "Indore",
        "address": "Sapna Sangeeta Road, Indore, MP",
        "service_area": "Central India",
        "pricing_model": "FIXED_PACKAGE",
        "base_price": 15000.0,
        "rating": 4.7,
        "reviews_count": 52,
        "images": [
            "https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=800&q=80"
        ],
        "contact_email": "security@falconelite.in",
        "contact_phone": "+91 99930 77112",
        "services": [
            {"name": "Squad of 6 Security Marshals & Door Screening", "price": 18000.0, "pricing_unit": "per event", "description": "Trained security personnel in formal black uniforms with handheld metal detectors"},
            {"name": "VIP Executive Protection Escort", "price": 12000.0, "pricing_unit": "per day", "description": "Personal security officer for visiting celebrity or keynote dignitary"}
        ]
    },
    {
        "name": "Royal Chariot & Luxury Fleet Transfers",
        "slug": "royal-chariot-transfers",
        "category_slug": "transportation",
        "description": "Luxury bridal transport including vintage convertibles, Mercedes-Benz sedans, and AC Volvo luxury buses for wedding guests.",
        "city": "Indore",
        "address": "Geeta Bhawan, Indore, MP",
        "service_area": "Indore, Bhopal, Ujjain",
        "pricing_model": "FIXED_PACKAGE",
        "base_price": 20000.0,
        "rating": 4.8,
        "reviews_count": 64,
        "images": [
            "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80"
        ],
        "contact_email": "fleet@royalchariot.in",
        "contact_phone": "+91 98930 11442",
        "services": [
            {"name": "Vintage Convertible Bridal Entry Car", "price": 22000.0, "pricing_unit": "per event", "description": "Chauffeured classic 1960s roadster decorated with fresh white orchids"},
            {"name": "Twin 45-Seater Luxury AC Guest Shuttles", "price": 32000.0, "pricing_unit": "per day", "description": "Airport/railway station pickups and hotel-to-venue group transfers"}
        ]
    },
    {
        "name": "AcousticStage & Hybrid Conference Systems",
        "slug": "acousticstage-mumbai",
        "category_slug": "audio-visual-staging",
        "description": "BKC Mumbai based AV integrator providing multi-language simultaneous translation booths, Shure conference goosenecks, and webcasting.",
        "city": "Mumbai",
        "address": "Bandra Kurla Complex, Mumbai, Maharashtra",
        "service_area": "Pan-India",
        "pricing_model": "FIXED_PACKAGE",
        "base_price": 55000.0,
        "rating": 4.9,
        "reviews_count": 130,
        "images": [
            "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=800&q=80"
        ],
        "contact_email": "info@acousticstage.com",
        "contact_phone": "+91 98200 55667",
        "services": [
            {"name": "Summit Simultaneous Interpretation System", "price": 65000.0, "pricing_unit": "per day", "description": "2 Soundproof interpreter booths + 150 wireless infrared receiver headsets"},
            {"name": "Boardroom Digital Discussion Network", "price": 40000.0, "pricing_unit": "per day", "description": "24 Delegate push-to-talk gooseneck mics with automated PTZ camera tracking"}
        ]
    }
]


class VendorServiceManager:
    """Handles vendor catalog management, seeding, and event-tailored recommendation."""

    @staticmethod
    async def seed_vendors_if_needed(db: AsyncSession):
        """Seeds initial categories and real Indian vendors if table is empty."""
        stmt = select(VendorCategory)
        res = await db.execute(stmt)
        existing_cats = res.scalars().all()

        if not existing_cats:
            cat_map = {}
            for c_data in INITIAL_CATEGORIES:
                cat = VendorCategory(
                    id=str(uuid.uuid4()),
                    name=c_data["name"],
                    slug=c_data["slug"],
                    description=c_data["description"],
                    icon=c_data["icon"],
                )
                db.add(cat)
                cat_map[c_data["slug"]] = cat
            await db.flush()

            # Seed vendors
            for v_data in INITIAL_VENDORS:
                cat_slug = v_data["category_slug"]
                parent_cat = cat_map.get(cat_slug)
                if not parent_cat:
                    continue

                v = Vendor(
                    id=str(uuid.uuid4()),
                    name=v_data["name"],
                    slug=v_data["slug"],
                    category_id=parent_cat.id,
                    description=v_data["description"],
                    city=v_data["city"],
                    address=v_data["address"],
                    service_area=v_data["service_area"],
                    pricing_model=v_data["pricing_model"],
                    base_price=v_data["base_price"],
                    rating=v_data["rating"],
                    reviews_count=v_data["reviews_count"],
                    verification_status="VERIFIED",
                    images=v_data["images"],
                    contact_email=v_data["contact_email"],
                    contact_phone=v_data["contact_phone"],
                )
                db.add(v)
                await db.flush()

                # Add services
                for s_data in v_data.get("services", []):
                    s = VendorService(
                        id=str(uuid.uuid4()),
                        vendor_id=v.id,
                        name=s_data["name"],
                        description=s_data["description"],
                        price=s_data["price"],
                        pricing_unit=s_data["pricing_unit"],
                    )
                    db.add(s)

            await db.commit()
            logger.info("Successfully seeded Eventora vendor marketplace.")

    @staticmethod
    async def list_categories(db: AsyncSession) -> List[VendorCategoryRead]:
        await VendorServiceManager.seed_vendors_if_needed(db)
        stmt = select(VendorCategory).order_by(VendorCategory.name.asc())
        res = await db.execute(stmt)
        cats = res.scalars().all()
        return [
            VendorCategoryRead(
                id=c.id,
                name=c.name,
                slug=c.slug,
                description=c.description,
                icon=c.icon,
            )
            for c in cats
        ]

    @staticmethod
    async def list_vendors(db: AsyncSession, request: VendorSearchRequest) -> List[VendorRead]:
        await VendorServiceManager.seed_vendors_if_needed(db)
        query = select(Vendor).options(selectinload(Vendor.category))

        filters = []
        if request.city and request.city.strip():
            c_clean = request.city.strip().lower()
            filters.append(Vendor.city.ilike(f"%{c_clean}%"))

        if request.category and request.category.strip():
            cat_slug = request.category.strip().lower()
            query = query.join(Vendor.category).where(
                or_(VendorCategory.slug == cat_slug, VendorCategory.name.ilike(f"%{cat_slug}%"))
            )

        if request.max_price is not None and request.max_price > 0:
            filters.append(Vendor.base_price <= request.max_price)

        if request.min_rating is not None and request.min_rating > 0:
            filters.append(Vendor.rating >= request.min_rating)

        if request.query and request.query.strip():
            q_clean = f"%{request.query.strip()}%"
            filters.append(or_(Vendor.name.ilike(q_clean), Vendor.description.ilike(q_clean)))

        if filters:
            query = query.where(and_(*filters))

        query = query.order_by(Vendor.rating.desc(), Vendor.reviews_count.desc()).limit(request.top_n)
        res = await db.execute(query)
        vendors = res.scalars().all()

        results = []
        for v in vendors:
            results.append(
                VendorRead(
                    id=v.id,
                    name=v.name,
                    slug=v.slug,
                    category_id=v.category_id,
                    category_name=v.category.name if v.category else None,
                    description=v.description,
                    city=v.city,
                    address=v.address,
                    service_area=v.service_area,
                    pricing_model=v.pricing_model,
                    base_price=v.base_price,
                    rating=v.rating,
                    reviews_count=v.reviews_count,
                    verification_status=v.verification_status,
                    images=v.images,
                    contact_email=v.contact_email,
                    contact_phone=v.contact_phone,
                )
            )
        return results

    @staticmethod
    async def get_vendor_by_id(db: AsyncSession, vendor_id: str) -> Optional[VendorDetailRead]:
        await VendorServiceManager.seed_vendors_if_needed(db)
        stmt = (
            select(Vendor)
            .options(selectinload(Vendor.category), selectinload(Vendor.services))
            .where(Vendor.id == vendor_id)
        )
        res = await db.execute(stmt)
        v = res.scalars().first()
        if not v:
            return None

        return VendorDetailRead(
            id=v.id,
            name=v.name,
            slug=v.slug,
            category_id=v.category_id,
            category_name=v.category.name if v.category else None,
            description=v.description,
            city=v.city,
            address=v.address,
            service_area=v.service_area,
            pricing_model=v.pricing_model,
            base_price=v.base_price,
            rating=v.rating,
            reviews_count=v.reviews_count,
            verification_status=v.verification_status,
            images=v.images,
            contact_email=v.contact_email,
            contact_phone=v.contact_phone,
            category=VendorCategoryRead(
                id=v.category.id,
                name=v.category.name,
                slug=v.category.slug,
                description=v.category.description,
                icon=v.category.icon,
            ) if v.category else None,
            services=[
                VendorServiceRead(
                    id=s.id,
                    name=s.name,
                    description=s.description,
                    price=s.price,
                    pricing_unit=s.pricing_unit,
                )
                for s in v.services
            ],
        )

    @staticmethod
    async def recommend_vendors(db: AsyncSession, request: VendorRecommendationRequest) -> VendorRecommendationResponse:
        """
        Ranks and recommends event-appropriate vendors based on event typology,
        location, guest count, and service categories.
        """
        await VendorServiceManager.seed_vendors_if_needed(db)
        event_clean = request.event_type.strip().lower()
        priorities = EVENT_CATEGORY_PRIORITIES.get(event_clean, ["catering", "audio-visual-staging", "photography", "decoration"])

        # Fetch all vendors
        stmt = select(Vendor).options(selectinload(Vendor.category))
        res = await db.execute(stmt)
        all_vendors = res.scalars().all()

        ranked: List[RankedVendorResult] = []
        target_city = (request.city or "Indore").strip().lower()

        for v in all_vendors:
            score = 60.0
            reasons = []
            is_tailored = False
            cat_slug = v.category.slug if v.category else ""

            # 1. Event Type Relevance Boost
            if cat_slug in priorities:
                priority_index = priorities.index(cat_slug)
                # Higher priority gets up to +25 score
                priority_boost = 25.0 - (priority_index * 3.5)
                score += priority_boost
                is_tailored = True
                reasons.append(f"Essential service category for {request.event_type.title()} events")

            # 2. Location Proximity
            v_city_clean = v.city.strip().lower()
            if target_city == v_city_clean or target_city in v_city_clean or v_city_clean in target_city:
                score += 15.0
                reasons.append(f"Local vendor verified in {v.city}")
            elif "central india" in v.service_area.lower() or "pan-india" in v.service_area.lower():
                score += 8.0
                reasons.append(f"Provides service coverage in {request.city}")

            # 3. Rating & Verified status
            if v.rating >= 4.9:
                score += 5.0
                reasons.append(f"Top-rated {v.rating:.1f}★ with {v.reviews_count} verified reviews")

            # 4. Budget check if provided
            if request.budget and request.budget > 0:
                if v.base_price <= request.budget * 0.4:
                    reasons.append("Economical fit within event budget")

            score = round(min(100.0, score), 1)

            v_read = VendorRead(
                id=v.id,
                name=v.name,
                slug=v.slug,
                category_id=v.category_id,
                category_name=v.category.name if v.category else None,
                description=v.description,
                city=v.city,
                address=v.address,
                service_area=v.service_area,
                pricing_model=v.pricing_model,
                base_price=v.base_price,
                rating=v.rating,
                reviews_count=v.reviews_count,
                verification_status=v.verification_status,
                images=v.images,
                contact_email=v.contact_email,
                contact_phone=v.contact_phone,
            )

            ranked.append(
                RankedVendorResult(
                    vendor=v_read,
                    match_score=score,
                    match_percentage=int(score),
                    relevance_reasons=reasons[:3],
                    is_event_tailored=is_tailored,
                )
            )

        # Sort descending by match score
        ranked.sort(key=lambda r: (r.match_score, r.vendor.rating), reverse=True)
        top_results = ranked[:request.top_n]

        # Group by category
        grouped: Dict[str, List[Any]] = {}
        for r in top_results:
            c_name = r.vendor.category_name or "Other Services"
            if c_name not in grouped:
                grouped[c_name] = []
            grouped[c_name].append(r.model_dump())

        return VendorRecommendationResponse(
            event_type=request.event_type,
            city=request.city,
            total_evaluated=len(all_vendors),
            recommendations=top_results,
            categorized_recommendations=grouped,
        )


vendor_service = VendorServiceManager()
