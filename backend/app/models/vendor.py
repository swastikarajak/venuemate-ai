from typing import List, Optional
from datetime import date
from sqlalchemy import String, Text, Integer, Float, Date, Boolean, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.base import Base, UUIDMixin, TimestampMixin


class VendorCategory(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "vendor_categories"

    name: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    icon: Mapped[str] = mapped_column(String(50), default="Briefcase", nullable=False)

    # Relationships
    vendors: Mapped[List["Vendor"]] = relationship(
        "Vendor",
        back_populates="category",
        cascade="all, delete-orphan",
    )


class Vendor(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "vendors"

    name: Mapped[str] = mapped_column(String(150), nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(150), unique=True, index=True, nullable=False)
    category_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("vendor_categories.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    description: Mapped[str] = mapped_column(Text, nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    address: Mapped[str] = mapped_column(String(255), nullable=False)
    service_area: Mapped[str] = mapped_column(String(150), default="Regional & Pan-India", nullable=False)

    # Pricing & Model
    pricing_model: Mapped[str] = mapped_column(String(50), default="FIXED_PACKAGE", nullable=False)  # PER_PERSON, PER_HOUR, FIXED_PACKAGE
    base_price: Mapped[float] = mapped_column(Float, nullable=False, index=True)  # in INR

    # Social Proof & Verification
    rating: Mapped[float] = mapped_column(Float, default=4.8, nullable=False)
    reviews_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    verification_status: Mapped[str] = mapped_column(String(50), default="VERIFIED", nullable=False)

    # Media & Contact
    images: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    contact_email: Mapped[str] = mapped_column(String(255), nullable=False)
    contact_phone: Mapped[str] = mapped_column(String(50), nullable=False)

    # Relationships
    category: Mapped["VendorCategory"] = relationship("VendorCategory", back_populates="vendors")
    services: Mapped[List["VendorService"]] = relationship(
        "VendorService",
        back_populates="vendor",
        cascade="all, delete-orphan",
    )
    availability: Mapped[List["VendorAvailability"]] = relationship(
        "VendorAvailability",
        back_populates="vendor",
        cascade="all, delete-orphan",
    )


class VendorService(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "vendor_services"

    vendor_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("vendors.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    price: Mapped[float] = mapped_column(Float, nullable=False)
    pricing_unit: Mapped[str] = mapped_column(String(50), default="per event", nullable=False)  # per person, per day, package

    # Relationships
    vendor: Mapped["Vendor"] = relationship("Vendor", back_populates="services")


class VendorAvailability(Base, UUIDMixin):
    __tablename__ = "vendor_availability"

    vendor_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("vendors.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    is_available: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Relationships
    vendor: Mapped["Vendor"] = relationship("Vendor", back_populates="availability")
