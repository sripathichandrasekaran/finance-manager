from enum import Enum
from sqlalchemy import Column, Integer, String, Text, Enum as SAEnum

from app.db.session import Base
from app.models.base import TimestampMixin


class EnquiryStatus(str, Enum):
    NEW = "new"
    PENDING = "pending"
    CONTACTED = "contacted"
    CONVERTED = "converted"
    ARCHIVED = "archived"


class EnquirySource(str, Enum):
    PORTFOLIO = "portfolio"
    WEBSITE = "website"
    OTHER = "other"


class Enquiry(Base, TimestampMixin):
    """Portfolio/contact form enquiries from potential clients."""

    __tablename__ = "enquiries"

    id = Column(Integer, primary_key=True)
    name = Column(String(120), nullable=False)
    email = Column(String(120), nullable=False, index=True)
    project = Column(String(120), nullable=True)
    message = Column(Text, nullable=False)
    source = Column(SAEnum(EnquirySource), default=EnquirySource.PORTFOLIO, nullable=False)
    status = Column(SAEnum(EnquiryStatus), default=EnquiryStatus.NEW, nullable=False)
    notes = Column(Text, nullable=True)
    ip_address = Column(String(45), nullable=True)
    user_agent = Column(String(255), nullable=True)
