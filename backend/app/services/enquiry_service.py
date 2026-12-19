from typing import List, Optional
from sqlalchemy.orm import Session

from app.models.enquiry import Enquiry, EnquiryStatus, EnquirySource
from app.repositories.enquiry_repository import EnquiryRepository


class EnquiryService:
    def __init__(self, db: Session):
        self.repo = EnquiryRepository(db)

    def create_enquiry(
        self,
        name: str,
        email: str,
        message: str,
        project: Optional[str] = None,
        source: EnquirySource = EnquirySource.PORTFOLIO,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
    ) -> Enquiry:
        return self.repo.create(
            name=name,
            email=email,
            message=message,
            project=project,
            source=source,
            status=EnquiryStatus.NEW,
            ip_address=ip_address,
            user_agent=user_agent,
        )

    def get_enquiry(self, enquiry_id: int) -> Optional[Enquiry]:
        return self.repo.get(enquiry_id)

    def list_enquiries(
        self,
        skip: int = 0,
        limit: int = 100,
        status: Optional[EnquiryStatus] = None,
        source: Optional[EnquirySource] = None,
        search: Optional[str] = None,
    ) -> List[Enquiry]:
        return self.repo.list(skip=skip, limit=limit, status=status, source=source, search=search)

    def count_enquiries(self) -> int:
        return self.repo.count()

    def update_enquiry(self, enquiry_id: int, **kwargs) -> Optional[Enquiry]:
        enquiry = self.repo.get(enquiry_id)
        if not enquiry:
            return None
        return self.repo.update(enquiry, **kwargs)

    def delete_enquiry(self, enquiry_id: int) -> bool:
        enquiry = self.repo.get(enquiry_id)
        if not enquiry:
            return False
        self.repo.delete(enquiry)
        return True
