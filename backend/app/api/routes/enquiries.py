from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.enquiry import EnquiryStatus, EnquirySource
from app.schemas.enquiry import EnquiryCreate, EnquiryRead, EnquiryUpdate
from app.services.enquiry_service import EnquiryService
from app.api.deps import require_auth

router = APIRouter()


@router.post("/", response_model=EnquiryRead, status_code=status.HTTP_201_CREATED)
def create_enquiry(
    enquiry: EnquiryCreate,
    request: Request,
    db: Session = Depends(get_db),
):
    """
    Create an enquiry (contact form submission).
    This endpoint is intentionally NOT protected to allow external forms (e.g., portfolio site) to submit.
    """
    service = EnquiryService(db)

    client_host = request.client.host if request.client else None
    ua = request.headers.get("user-agent")

    created = service.create_enquiry(
        name=enquiry.name,
        email=enquiry.email,
        message=enquiry.message,
        project=enquiry.project,
        source=enquiry.source,
        ip_address=enquiry.ip_address or client_host,
        user_agent=enquiry.user_agent or ua,
    )
    return created


@router.get("/", response_model=list[EnquiryRead], dependencies=[Depends(require_auth)])
def list_enquiries(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    status: Optional[EnquiryStatus] = None,
    source: Optional[EnquirySource] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    service = EnquiryService(db)
    return service.list_enquiries(
        skip=skip,
        limit=limit,
        status=status,
        source=source,
        search=search,
    )


@router.get("/count", dependencies=[Depends(require_auth)])
def count_enquiries(db: Session = Depends(get_db)):
    service = EnquiryService(db)
    return {"count": service.count_enquiries()}


@router.get("/{enquiry_id}", response_model=EnquiryRead, dependencies=[Depends(require_auth)])
def get_enquiry(enquiry_id: int, db: Session = Depends(get_db)):
    service = EnquiryService(db)
    enquiry = service.get_enquiry(enquiry_id)
    if not enquiry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enquiry not found")
    return enquiry


@router.patch("/{enquiry_id}", response_model=EnquiryRead, dependencies=[Depends(require_auth)])
def update_enquiry(enquiry_id: int, payload: EnquiryUpdate, db: Session = Depends(get_db)):
    service = EnquiryService(db)
    enquiry = service.update_enquiry(
        enquiry_id,
        status=payload.status,
        notes=payload.notes,
        source=payload.source,
    )
    if not enquiry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enquiry not found")
    return enquiry


@router.delete("/{enquiry_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_auth)])
def delete_enquiry(enquiry_id: int, db: Session = Depends(get_db)):
    service = EnquiryService(db)
    if not service.delete_enquiry(enquiry_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enquiry not found")
    return None
