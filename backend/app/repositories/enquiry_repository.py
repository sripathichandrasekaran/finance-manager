from typing import List, Optional
from sqlalchemy.orm import Session

from app.models.enquiry import Enquiry, EnquiryStatus, EnquirySource


class EnquiryRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(
        self,
        name: str,
        email: str,
        message: str,
        project: Optional[str] = None,
        source: EnquirySource = EnquirySource.PORTFOLIO,
        status: EnquiryStatus = EnquiryStatus.NEW,
        notes: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> Enquiry:
        enquiry = Enquiry(
            name=name,
            email=email,
            project=project,
            message=message,
            source=source,
            status=status,
            notes=notes,
            ip_address=ip_address,
            user_agent=user_agent,
        )
        self.db.add(enquiry)
        self.db.commit()
        self.db.refresh(enquiry)
        return enquiry

    def get(self, enquiry_id: int) -> Optional[Enquiry]:
        return self.db.query(Enquiry).filter(Enquiry.id == enquiry_id).first()

    def list(
        self,
        skip: int = 0,
        limit: int = 100,
        status: Optional[EnquiryStatus] = None,
        source: Optional[EnquirySource] = None,
        search: Optional[str] = None,
    ) -> List[Enquiry]:
        q = self.db.query(Enquiry)

        if status:
            q = q.filter(Enquiry.status == status)
        if source:
            q = q.filter(Enquiry.source == source)
        if search:
            term = f"%{search}%"
            q = q.filter(
                (Enquiry.name.ilike(term))
                | (Enquiry.email.ilike(term))
                | (Enquiry.message.ilike(term))
                | (Enquiry.project.ilike(term))
            )

        return q.order_by(Enquiry.created_at.desc()).offset(skip).limit(limit).all()

    def count(self) -> int:
        return self.db.query(Enquiry).count()

    def update(self, enquiry: Enquiry, **kwargs) -> Enquiry:
        for key, value in kwargs.items():
            if hasattr(enquiry, key) and value is not None:
                setattr(enquiry, key, value)
        self.db.commit()
        self.db.refresh(enquiry)
        return enquiry

    def delete(self, enquiry: Enquiry) -> None:
        self.db.delete(enquiry)
        self.db.commit()
