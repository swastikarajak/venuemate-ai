import asyncio
import logging
from datetime import date, time, timedelta
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import async_session_maker, init_db_tables
from app.models.venue import Venue, Amenity, VenueAmenity
from app.models.slot import AvailabilitySlot
from app.schemas.venue import VenueRead, AmenityRead

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("seed")

AMENITIES_DATA = [
    {"name": "High-Speed Fiber Wi-Fi", "slug": "fiber-wifi", "category": "Facility", "icon": "Wifi"},
    {"name": "4K Laser Projector & Screen", "slug": "4k-projector", "category": "A/V", "icon": "Tv"},
    {"name": "Concert Audio & Wireless Mics", "slug": "audio-mics", "category": "A/V", "icon": "Mic2"},
    {"name": "Commercial Kitchen & Royal Catering", "slug": "commercial-kitchen", "category": "Catering", "icon": "UtensilsCrossed"},
    {"name": "Full Bar & Beverage Station", "slug": "full-bar", "category": "Catering", "icon": "Wine"},
    {"name": "Dedicated Valet Parking", "slug": "valet-parking", "category": "Facility", "icon": "Car"},
    {"name": "Royal Heritage Garden & Lawns", "slug": "heritage-lawns", "category": "Atmosphere", "icon": "Sun"},
    {"name": "Waterfront & Lake Views", "slug": "lake-views", "category": "Atmosphere", "icon": "Compass"},
    {"name": "Central Air Conditioning", "slug": "central-ac", "category": "Facility", "icon": "Sparkles"},
    {"name": "Intelligent Mood & Stage Lighting", "slug": "stage-lighting", "category": "Atmosphere", "icon": "Sparkles"},
]

VENUES_DATA = [
    {
        "name": "Brilliant Convention Centre",
        "slug": "brilliant-convention-centre-indore",
        "description": "Central India's foremost exhibition and convention destination situated in Vijay Nagar, Indore. Boasting 100,000+ sq ft of pillarless halls, state-of-the-art acoustic design, gigabit fiber infrastructure, and multiple breakout suites. The premier venue for national tech hackathons, international summits, and grand corporate expos.",
        "short_description": "Premier convention centre in Indore with 100k sq ft pillarless halls, gigabit Wi-Fi, and acoustic breakout rooms.",
        "address": "Plot No. 5, Scheme No. 78, Part II, Vijay Nagar",
        "city": "Indore",
        "state": "Madhya Pradesh",
        "postal_code": "452010",
        "capacity_min": 100,
        "capacity_max": 3500,
        "price_per_hour": 28000.0,
        "base_booking_fee": 15000.0,
        "cleaning_fee": 8000.0,
        "rating": 4.92,
        "reviews_count": 142,
        "images": [
            "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80",
        ],
        "rules": [
            "Sound levels must adhere to local municipal standards after 10:00 PM",
            "Exhibition freight must use designated service bays",
            "Security clearance required for VIP convoys",
        ],
        "cancellation_policy": "Full refund up to 30 days before booking date; 50% between 15-30 days.",
        "amenity_slugs": ["fiber-wifi", "4k-projector", "audio-mics", "valet-parking", "central-ac", "stage-lighting"],
    },
    {
        "name": "Indore Marriott Hotel",
        "slug": "indore-marriott-hotel",
        "description": "A luxury 5-star hospitality landmark featuring the Grand Crystal Ballroom and manicured landscaped lawns near Meghdoot Garden. Renowned for regal destination weddings, executive corporate leadership summits, and bespoke celebratory banquets with gourmet live culinary kitchens.",
        "short_description": "Luxury 5-star ballroom and landscaped celebration lawns in Indore with gourmet live catering.",
        "address": "H-2, Scheme No 54, Meghdoot Garden, Vijay Nagar",
        "city": "Indore",
        "state": "Madhya Pradesh",
        "postal_code": "452010",
        "capacity_min": 50,
        "capacity_max": 1200,
        "price_per_hour": 35000.0,
        "base_booking_fee": 20000.0,
        "cleaning_fee": 10000.0,
        "rating": 4.95,
        "reviews_count": 98,
        "images": [
            "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1200&q=80",
        ],
        "rules": [
            "Outside catering requires hotel management approval",
            "Valet parking mandatory for gatherings exceeding 200 guests",
            "Fireworks permitted in open lawn perimeters only",
        ],
        "cancellation_policy": "Full refund up to 21 days prior; 50% within 14 days.",
        "amenity_slugs": ["fiber-wifi", "audio-mics", "commercial-kitchen", "full-bar", "valet-parking", "central-ac", "heritage-lawns"],
    },
    {
        "name": "Kushabhau Thakre Convention Centre (Minto Hall)",
        "slug": "kushabhau-thakre-minto-hall-bhopal",
        "description": "An iconic heritage palace building in the heart of Bhopal, meticulously restored into an ultra-modern convention and cultural center. Combines century-old red sandstone architectural grandeur with modern digital acoustics, amphitheatre lawns, and expansive conference auditoriums.",
        "short_description": "Historic red sandstone heritage palace in Bhopal converted into a world-class convention and summit centre.",
        "address": "Jehan Numa Palace Precinct, Jahangirabad",
        "city": "Bhopal",
        "state": "Madhya Pradesh",
        "postal_code": "462008",
        "capacity_min": 60,
        "capacity_max": 1500,
        "price_per_hour": 30000.0,
        "base_booking_fee": 18000.0,
        "cleaning_fee": 9000.0,
        "rating": 4.91,
        "reviews_count": 112,
        "images": [
            "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1200&q=80",
        ],
        "rules": [
            "Heritage structure preservation rules strictly enforced",
            "No drilling or structural alteration of historic stonework",
            "Official booking permit required 7 days prior",
        ],
        "cancellation_policy": "Full refund up to 30 days prior; non-refundable under 15 days.",
        "amenity_slugs": ["fiber-wifi", "4k-projector", "audio-mics", "valet-parking", "central-ac", "heritage-lawns"],
    },
    {
        "name": "Noor-Us-Sabah Palace",
        "slug": "noor-us-sabah-palace-bhopal",
        "description": "Perched atop a verdant hill overlooking the tranquil Upper Lake of Bhopal, this royal heritage palace was built in the 1920s by the Nawab of Bhopal. Featuring sprawling emerald lawns, royal courtyard pavilions, and bespoke Nawabi cuisine for fairy-tale weddings and private celebrations.",
        "short_description": "Regal 1920s royal heritage palace overlooking Bhopal's Upper Lake with emerald wedding lawns.",
        "address": "VIP Road, Kohefiza",
        "city": "Bhopal",
        "state": "Madhya Pradesh",
        "postal_code": "462001",
        "capacity_min": 40,
        "capacity_max": 1800,
        "price_per_hour": 38000.0,
        "base_booking_fee": 25000.0,
        "cleaning_fee": 12000.0,
        "rating": 4.96,
        "reviews_count": 87,
        "images": [
            "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=80",
        ],
        "rules": [
            "Regal decor arrangements must preserve heritage lawns",
            "Guest capacity restricted to verified invitation list",
        ],
        "cancellation_policy": "Full refund up to 28 days prior; 50% between 14-28 days.",
        "amenity_slugs": ["fiber-wifi", "audio-mics", "commercial-kitchen", "valet-parking", "heritage-lawns", "lake-views", "stage-lighting"],
    },
    {
        "name": "Taj Usha Kiran Palace",
        "slug": "taj-usha-kiran-palace-gwalior",
        "description": "A 140-year-old royal guest house built by the Scindia dynasty nestled amidst 9 acres of landscaped Mughal gardens in Gwalior. Features hand-carved stone filigree screens, royal courtyards, and palatial banquet suites, creating an unmatched setting for royal destination weddings and cultural galas.",
        "short_description": "140-year-old royal Scindia palace in Gwalior nestled in 9 acres of landscaped Mughal gardens.",
        "address": "Jayendraganj, Lashkar",
        "city": "Gwalior",
        "state": "Madhya Pradesh",
        "postal_code": "474009",
        "capacity_min": 50,
        "capacity_max": 1200,
        "price_per_hour": 42000.0,
        "base_booking_fee": 25000.0,
        "cleaning_fee": 15000.0,
        "rating": 4.97,
        "reviews_count": 94,
        "images": [
            "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1200&q=80",
        ],
        "rules": [
            "Decorators must coordinate with heritage conservator",
            "Drone photography requires prior civil aviation permit",
        ],
        "cancellation_policy": "Full refund up to 30 days prior; 50% between 15-30 days.",
        "amenity_slugs": ["fiber-wifi", "audio-mics", "commercial-kitchen", "valet-parking", "heritage-lawns", "central-ac", "stage-lighting"],
    },
    {
        "name": "Narmada Jacksons Hotel",
        "slug": "narmada-jacksons-jabalpur",
        "description": "Central India's historic British heritage landmark hotel in Jabalpur, featuring grand Victorian high-ceiling ballrooms, lush garden courtyards, and classical crystal chandeliers. Renowned for elegant receptions, corporate conclaves, and family celebrations.",
        "short_description": "Grand historic British heritage hotel in Jabalpur with Victorian ballrooms and garden courtyards.",
        "address": "Govt. Telegraph Workshop Road, South Civil Lines",
        "city": "Jabalpur",
        "state": "Madhya Pradesh",
        "postal_code": "482001",
        "capacity_min": 30,
        "capacity_max": 750,
        "price_per_hour": 22000.0,
        "base_booking_fee": 12000.0,
        "cleaning_fee": 6000.0,
        "rating": 4.88,
        "reviews_count": 68,
        "images": [
            "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80",
        ],
        "rules": [
            "Adherence to noise curfews after 10:30 PM",
            "Valet service provided at main gates",
        ],
        "cancellation_policy": "Full refund up to 14 days prior to booking.",
        "amenity_slugs": ["fiber-wifi", "audio-mics", "valet-parking", "central-ac", "heritage-lawns"],
    },
    {
        "name": "Bharat Mandapam (IECC)",
        "slug": "bharat-mandapam-new-delhi",
        "description": "India's premier international convention and exhibition complex at Pragati Maidan, New Delhi. Hosted the prestigious G20 Summit with grand plenary halls, state-of-the-art translation booths, ultra-high-density wireless, VIP lounges, and architectural amphitheatre. The pinnacle venue for global tech summits, hackathons, and exhibitions.",
        "short_description": "India's G20 summit venue at Pragati Maidan, New Delhi, with world-class plenary halls and technology.",
        "address": "Pragati Maidan, Bhairon Marg",
        "city": "New Delhi",
        "state": "Delhi",
        "postal_code": "110001",
        "capacity_min": 200,
        "capacity_max": 7000,
        "price_per_hour": 65000.0,
        "base_booking_fee": 40000.0,
        "cleaning_fee": 20000.0,
        "rating": 4.98,
        "reviews_count": 210,
        "images": [
            "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80",
        ],
        "rules": [
            "Strict protocol and security clearance for all delegates",
            "Heavy production equipment moves during scheduled logistics windows",
        ],
        "cancellation_policy": "Full refund up to 45 days prior; 50% between 20-45 days.",
        "amenity_slugs": ["fiber-wifi", "4k-projector", "audio-mics", "valet-parking", "central-ac", "stage-lighting"],
    },
    {
        "name": "Jio World Convention Centre",
        "slug": "jio-world-convention-centre-mumbai",
        "description": "Mumbai's international convention marvel located in the Bandra Kurla Complex (BKC). Spans multi-floor modular convention pavilions, the grand Lotus Ballroom, 5G-enabled gigabit wireless, and bespoke Michelin-standard banquet services for tech keynotes, luxury exhibitions, and celebrity nuptials.",
        "short_description": "World-class convention landmark in BKC Mumbai with Lotus Ballroom, 5G fiber, and luxury catering.",
        "address": "G Block, Bandra Kurla Complex, Bandra East",
        "city": "Mumbai",
        "state": "Maharashtra",
        "postal_code": "400051",
        "capacity_min": 150,
        "capacity_max": 5000,
        "price_per_hour": 75000.0,
        "base_booking_fee": 50000.0,
        "cleaning_fee": 25000.0,
        "rating": 4.99,
        "reviews_count": 285,
        "images": [
            "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80",
        ],
        "rules": [
            "Direct coordination with venue tech engineers for broadcast lines",
            "Underground parking access for registered vehicles",
        ],
        "cancellation_policy": "Full refund up to 30 days prior; 50% up to 14 days.",
        "amenity_slugs": ["fiber-wifi", "4k-projector", "audio-mics", "commercial-kitchen", "full-bar", "valet-parking", "central-ac", "stage-lighting"],
    },
    {
        "name": "Rambagh Palace",
        "slug": "rambagh-palace-jaipur",
        "description": "The 'Jewel of Jaipur', former residence of the Maharaja of Jaipur. Sprawling across 47 acres of tranquil royal gardens, marble colonnades, and opulent royal durbar halls, Rambagh Palace represents the quintessential Indian royal wedding and heritage luxury experience.",
        "short_description": "Iconic royal palace in Jaipur set in 47 acres of Mughal gardens for fairytale destination weddings.",
        "address": "Bhawani Singh Road",
        "city": "Jaipur",
        "state": "Rajasthan",
        "postal_code": "302005",
        "capacity_min": 50,
        "capacity_max": 1500,
        "price_per_hour": 85000.0,
        "base_booking_fee": 50000.0,
        "cleaning_fee": 30000.0,
        "rating": 4.99,
        "reviews_count": 178,
        "images": [
            "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
        ],
        "rules": [
            "Heritage palace guidelines apply across all gardens and courtyards",
            "Fireworks require royal estate administration permit",
        ],
        "cancellation_policy": "Full refund up to 45 days prior; non-refundable within 30 days.",
        "amenity_slugs": ["fiber-wifi", "audio-mics", "commercial-kitchen", "valet-parking", "heritage-lawns", "central-ac", "stage-lighting"],
    },
    {
        "name": "The Leela Palace Bengaluru",
        "slug": "the-leela-palace-bengaluru",
        "description": "Inspired by the architectural grandeur of the Royal Palace of Mysore, featuring ornate copper domes, arches, and ornate courtyards surrounded by lush greenery. Equipped with high-tech grand ballrooms for India's tech unicorns, AI hackathon summits, and elite celebrations.",
        "short_description": "Palatial Mysore-inspired luxury landmark in Bengaluru for tech unicorn summits and grand galas.",
        "address": "23, HAL Old Airport Rd, Kodihalli",
        "city": "Bengaluru",
        "state": "Karnataka",
        "postal_code": "560008",
        "capacity_min": 40,
        "capacity_max": 1200,
        "price_per_hour": 48000.0,
        "base_booking_fee": 30000.0,
        "cleaning_fee": 15000.0,
        "rating": 4.94,
        "reviews_count": 135,
        "images": [
            "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80",
            "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80",
        ],
        "rules": [
            "Gigabit dedicated lines available on request for live broadcasts",
            "Security screening at private gate for ballroom guests",
        ],
        "cancellation_policy": "Full refund up to 21 days prior; 50% within 14 days.",
        "amenity_slugs": ["fiber-wifi", "4k-projector", "audio-mics", "commercial-kitchen", "valet-parking", "central-ac", "stage-lighting"],
    },
]


async def seed_database(db: AsyncSession):
    """Inserts seed amenities, real Indian venues, availability slots, and vector index."""
    logger.info("Seeding amenities...")
    amenity_map = {}
    for a_data in AMENITIES_DATA:
        stmt = select(Amenity).where(Amenity.slug == a_data["slug"])
        existing = (await db.execute(stmt)).scalar_one_or_none()
        if not existing:
            amenity = Amenity(**a_data)
            db.add(amenity)
            await db.flush()
            amenity_map[a_data["slug"]] = amenity
        else:
            amenity_map[a_data["slug"]] = existing

    logger.info("Seeding Indian venues...")
    today = date.today()
    created_or_existing_venues = []

    for v_data in VENUES_DATA:
        slug = v_data["slug"]
        stmt = select(Venue).where(Venue.slug == slug)
        existing_venue = (await db.execute(stmt)).scalar_one_or_none()

        amenity_slugs = v_data.get("amenity_slugs", [])
        venue_attrs = {k: v for k, v in v_data.items() if k != "amenity_slugs"}

        if not existing_venue:
            venue = Venue(**venue_attrs)
            db.add(venue)
            await db.flush()

            # Attach amenities
            for a_slug in amenity_slugs:
                if a_slug in amenity_map:
                    link = VenueAmenity(
                        venue_id=venue.id,
                        amenity_id=amenity_map[a_slug].id,
                    )
                    db.add(link)

            # Generate availability slots for the next 30 days
            for day_offset in range(1, 31):
                slot_date = today + timedelta(days=day_offset)
                # Morning slot: 09:00 - 13:00
                db.add(
                    AvailabilitySlot(
                        venue_id=venue.id,
                        date=slot_date,
                        start_time=time(9, 0),
                        end_time=time(13, 0),
                        is_available=True,
                    )
                )
                # Evening slot: 14:00 - 22:00
                db.add(
                    AvailabilitySlot(
                        venue_id=venue.id,
                        date=slot_date,
                        start_time=time(14, 0),
                        end_time=time(22, 0),
                        is_available=True,
                    )
                )

            logger.info(f"Created venue: {venue.name} ({venue.city})")
            created_or_existing_venues.append((venue, amenity_slugs))
        else:
            created_or_existing_venues.append((existing_venue, amenity_slugs))

    await db.commit()
    logger.info("Database entities committed successfully.")

    # Index into ChromaDB Vector Store if accessible
    logger.info("Indexing venues into ChromaDB vector store...")
    try:
        from app.services.vector_service import vector_service
        indexed_venues: list[VenueRead] = []
        for v, a_slugs in created_or_existing_venues:
            amenities_read = [
                AmenityRead(
                    id=amenity_map[slug].id,
                    name=amenity_map[slug].name,
                    slug=amenity_map[slug].slug,
                    category=amenity_map[slug].category,
                    icon=amenity_map[slug].icon,
                )
                for slug in a_slugs
                if slug in amenity_map
            ]
            vr = VenueRead(
                id=v.id,
                name=v.name,
                slug=v.slug,
                description=v.description,
                short_description=v.short_description,
                address=v.address,
                city=v.city,
                state=v.state,
                postal_code=v.postal_code,
                capacity_min=v.capacity_min,
                capacity_max=v.capacity_max,
                price_per_hour=v.price_per_hour,
                base_booking_fee=v.base_booking_fee,
                cleaning_fee=v.cleaning_fee,
                rating=v.rating,
                reviews_count=v.reviews_count,
                images=v.images or [],
                rules=v.rules or [],
                cancellation_policy=v.cancellation_policy,
                is_active=getattr(v, "is_active", True),
                amenities=amenities_read,
            )
            indexed_venues.append(vr)

        count = vector_service.bulk_index_venues(indexed_venues)
        logger.info(f"Successfully indexed {count} venues into ChromaDB.")
    except Exception as exc:
        logger.warning(f"Vector indexing skipped during seed: {exc}")


async def main():
    await init_db_tables()
    async with async_session_maker() as session:
        await seed_database(session)


if __name__ == "__main__":
    asyncio.run(main())
