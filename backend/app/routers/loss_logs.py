from datetime import datetime
from typing import List, Optional

from fastapi import (
    APIRouter, 
    Depends, 
    HTTPException, 
    status,
    Query,
    Path
)

from sqlalchemy.orm import Session, joinedload
from typing import List

from app.database import get_db
from app.models import core as models
from app.schemas import core as schemas
from app.schemas import responses
from app.security import (
    get_current_user
)

from app.logging.logger import logger

from app.utils.query_sorting import apply_sorting
from app.utils.pagination import paginate

from app.services.loss_logs_service import register_loss

router = APIRouter(
    prefix="/losses",
    tags=["Loss Logs"]
)


# ==================================================
# LOG LOSS (CREATE)
# ==================================================

@router.post(
    "/",
    response_model=responses.SuccessMessageResponse[schemas.LossLogResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Register inventory loss",
    description=(
        "Registers an inventory loss, deducts stock from the selected batch, "
        "creates an inventory transaction record, and triggers a low-stock "
        "warning when the remaining stock reaches the configured threshold."
    ),
    responses={
        201: {"description": "Loss registered successfully"},
        400: {
            "description": (
                "Invalid batch, inactive product, insufficient stock, "
                "or invalid quantity."
            )
        },
        401: {"description": "Authentication required"},
        404: {"description": "Batch not found"},
    },
)
def log_loss(
    loss: schemas.LossLogCreate, 
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    new_loss = register_loss(
        db=db,
        current_user=current_user,
        loss=loss
    )
    
    return responses.SuccessMessageResponse(
        message="Loss registered successfully",
        data=new_loss
    )


# ==================================================
# GET ALL LOSS LOGS
# ==================================================

@router.get(
    "/",
    response_model=responses.PaginatedResponse[List[schemas.LossLogResponse]],
    summary="List inventory loss records",
    description=(
        "Returns a paginated list of inventory loss records. "
        "Administrators can view all losses, while employees "
        "can only view the losses they registered."
    ),
    responses={
        200: {"description": "Loss records retrieved successfully"},
        401: {"description": "Authentication required"},
    },
)
def get_all_loss_logs(
    skip: int = Query(
        default=0,
        ge=0,
        description="Number of loss records to skip."
    ),
    limit: int = Query(
        default=100,
        ge=1,
        le=100,
        description="Maximum number of loss records to return."
    ),
    product_id: Optional[int] = Query(
        default=None,
        gt=0,
        description="Filter by product ID (through the batch)."
    ),
    reason: Optional[schemas.LossReason] = Query(
        default=None,
        description="Filter by loss reason."
    ),
    user_id: Optional[int] = Query(
        default=None,
        gt=0,
        description="Filter by user ID (administrators only)."
    ),
    start_date: Optional[datetime] = Query(
        default=None,
        description="Return losses logged on or after this date."
    ),
    end_date: Optional[datetime] = Query(
        default=None,
        description="Return losses logged on or before this date."
    ),
    sort: str = Query(
        default="logged_at",
        description="Field used for sorting."
    ),
    order: str = Query(
        default="desc",
        pattern="^(asc|desc)$",
        description="Sorting direction: asc or desc."
    ),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Retrieve all loss logs.

    Administrators can view every record.

    Employees can only view their own records.

    B5: supports optional server-side filters by product, reason, user
    (administrators only) and date range. An inverted range is rejected with
    HTTP 400.
    """

    query = db.query(models.LossLog).options(
        joinedload(models.LossLog.batch).joinedload(models.InventoryBatch.product),
        joinedload(models.LossLog.user),
    )

    if (
        start_date is not None
        and end_date is not None
        and start_date > end_date
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="start_date must be earlier than or equal to end_date."
        )

    allowed_sort_fields = {
        "logged_at": models.LossLog.logged_at,
        "quantity_lost": models.LossLog.quantity_lost,
        "reason": models.LossLog.reason,
    }
    
    query = apply_sorting(
        query=query,
        sort=sort,
        order=order,
        allowed_fields=allowed_sort_fields,
    )
    
    if current_user.role != schemas.UserRole.ADMIN:
        query = query.filter(
            models.LossLog.user_id == current_user.id
        )
    elif user_id is not None:
        query = query.filter(
            models.LossLog.user_id == user_id
        )

    if product_id is not None:
        query = query.join(
            models.InventoryBatch,
            models.LossLog.batch_id == models.InventoryBatch.id
        ).filter(
            models.InventoryBatch.product_id == product_id
        )

    if reason is not None:
        query = query.filter(models.LossLog.reason == reason)

    if start_date is not None:
        query = query.filter(models.LossLog.logged_at >= start_date)

    if end_date is not None:
        query = query.filter(models.LossLog.logged_at <= end_date)
    
    loss_logs, pagination = paginate(
        query=query,
        skip=skip,
        limit=limit
    )
    
    return responses.PaginatedResponse(
        data=loss_logs,
        pagination=pagination
    )


# ==================================================
# GET LOSS LOG BY ID
# ==================================================

@router.get(
    "/{loss_id}",
    response_model=responses.SuccessResponse[schemas.LossLogResponse],
    summary="Retrieve a loss record",
    description=(
        "Returns the details of a specific inventory loss record "
        "by its identifier."
    ),
    responses={
        200: {"description": "Loss record retrieved successfully"},
        401: {"description": "Authentication required"},
        403: {"description": "Not authorized to access this loss record"},
        404: {"description": "Loss record not found"},
    },
)
def get_loss_log(
    loss_id: int = Path(
        ...,
        gt=0,
        description="Loss record ID."
    ),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Retrieve one loss log.
    """

    loss = (
        db.query(models.LossLog)
        .options(
            joinedload(models.LossLog.batch).joinedload(models.InventoryBatch.product),
            joinedload(models.LossLog.user),
        )
        .filter(models.LossLog.id == loss_id)
        .first()
    )

    if loss is None:
        raise HTTPException(
            status_code=404,
            detail="Loss log not found."
        )

    if (
        current_user.role != schemas.UserRole.ADMIN
        and loss.user_id != current_user.id
    ):
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to view this loss log."
        )

    return responses.SuccessResponse(
        data=loss
    )