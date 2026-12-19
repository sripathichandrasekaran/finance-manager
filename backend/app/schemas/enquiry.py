from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, EmailStr, field_validator

from app.models.enquiry import EnquiryStatus, EnquirySource


class EnquiryCreate(BaseModel):
    name: str
    email: EmailStr
    project: Optional[str] = None
    message: str
    source: EnquirySource = EnquirySource.PORTFOLIO
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None

    @field_validator("name", "message", "email")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Field cannot be empty")
        return v.strip()

    @field_validator("project")
    @classmethod
    def clean_optional(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        v = v.strip()
        return v if v else None


class EnquiryUpdate(BaseModel):
    status: Optional[EnquiryStatus] = None
    notes: Optional[str] = None
    source: Optional[EnquirySource] = None


class EnquiryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    project: Optional[str] = None
    message: str
    source: EnquirySource
    status: EnquiryStatus
    notes: Optional[str] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime
    updated_at: datetime
