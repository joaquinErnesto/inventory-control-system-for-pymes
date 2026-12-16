from fastapi import (
    APIRouter, 
    Depends, 
    HTTPException,
    Path,
    Query
)

from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func

from typing import Optional, List
from datetime import date, datetime, timedelta

from app.database import get_db
from app.models import core as models
from app.schemas import core as schemas
from app.schemas import responses
from app.security import get_current_user

router = APIRouter(
    prefix="/reports",
    tags=["Reports"]
)


# ==================================================
# GET LOW STOCK
# ==================================================

@router.get(
    "/low-stock",
    response_model=responses.SuccessResponse[List[schemas.LowStockItemResponse]],
    summary="Generate low stock report",
    description=(
        "Returns all active products whose total available stock is "
        "less than or equal to their configured minimum stock threshold. "
        "This report helps identify products that should be reordered."
    ),
    responses={
        200: {"description": "Low stock report generated successfully"},
        401: {"description": "Authentication required"},
        403: {"description": "Administrator privileges required"},
    },
)
def get_low_stock_report(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Returns a list of products whose total current quantity 
    is less than or equal to their defined minimum stock threshold.
    """
    
    if current_user.role != schemas.UserRole.ADMIN:
        raise HTTPException(
            status_code=403,
            detail="Only administrators can access reports."
        )
    
    results = (
        db.query(
            models.Product.id,
            models.Product.name,
            models.Product.min_stock_threshold,
            models.Category.name.label("category_name"),
            func.max(models.InventoryBatch.received_date).label("last_entry_at"),
            func.coalesce(
                func.sum(models.InventoryBatch.current_quantity),
                0
            ).label("current_stock")
        )
        .join(
            models.Category,
            models.Product.category_id == models.Category.id
        )
        .outerjoin(
            models.InventoryBatch,
            models.Product.id == models.InventoryBatch.product_id
        )
        .filter(models.Product.is_active.is_(True))
        .group_by(
            models.Product.id,
            models.Product.name,
            models.Product.min_stock_threshold,
            models.Category.name
        )
        .all()
    )

    report = []

    for row in results:

        if row.current_stock <= row.min_stock_threshold:

            report.append(
                schemas.LowStockItemResponse(
                    product_id=row.id,
                    product_name=row.name,
                    current_stock=row.current_stock,
                    min_threshold=row.min_stock_threshold,
                    status=(
                        "REORDER_NOW"
                        if row.current_stock < row.min_stock_threshold
                        else "AT_THRESHOLD"
                    ),
                    category_name=row.category_name,
                    last_entry_at=row.last_entry_at,
                )
            )

    return responses.SuccessResponse(
        data=report
    )


# ==================================================
# GET BATCH AUDIT
# ==================================================

@router.get(
    "/batch-audit/{batch_id}",
    response_model=responses.SuccessResponse[schemas.BatchAuditResponse],
    summary="Retrieve batch audit trail",
    description=(
        "Returns the complete inventory movement history for a specific "
        "inventory batch, including stock entries, sales, losses, and "
        "other recorded inventory transactions."
    ),
    responses={
        200: {"description": "Batch audit report retrieved successfully"},
        401: {"description": "Authentication required"},
        403: {"description": "Administrator privileges required"},
        404: {"description": "Inventory batch not found"},
    },
)
def get_batch_audit(
    batch_id: int = Path(
        ...,
        gt=0,
        description="Inventory batch ID."
    ), 
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Returns the complete movement history for a specific inventory batch.
    """
    
    if current_user.role != schemas.UserRole.ADMIN:
        raise HTTPException(
            status_code=403,
            detail="Only administrators can access reports."
        )
    
    # 1. Verify the batch exists
    batch = (
        db.query(models.InventoryBatch)
        .filter(models.InventoryBatch.id == batch_id)
        .first()
    )
    
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found.")

    # 2. Query all transactions linked to this batch
    transactions = db.query(models.InventoryTransaction).filter(
        models.InventoryTransaction.batch_id == batch_id
    ).order_by(models.InventoryTransaction.performed_at.asc()).all()

    # 3. Format the audit trail
    audit_trail = []
    for tx in transactions:
        audit_trail.append(
            schemas.BatchAuditTransactionResponse(
                performed_at=tx.performed_at,
                type=tx.transaction_type,
                quantity_change=tx.quantity_changed,
                user_id=tx.user_id,
                sale_id=tx.sale_id,
                loss_id=tx.loss_id,
                notes=tx.notes,
            )
        )
    
    report = schemas.BatchAuditResponse(
        batch_id=batch.id,
        product_name=batch.product.name,
        batch_number=batch.batch_number,
        initial_quantity=batch.initial_quantity,
        current_quantity=batch.current_quantity,
        audit_trail=audit_trail,
    )
      
    return responses.SuccessResponse(
        data=report
    )


# ==================================================
# GET SALES PERFORMANCE
# ==================================================

@router.get(
    "/sales-performance",
    response_model=responses.SuccessResponse[schemas.SalesPerformanceResponse],
    summary="Generate sales performance report",
    description=(
        "Calculates sales performance metrics within a specified date range. "
        "Optionally filters results for a specific customer and returns "
        "sales count, total revenue, average sale value, and the matching "
        "sales records."
    ),
    responses={
        200: {"description": "Sales performance report generated successfully"},
        400: {"description": "Invalid date range"},
        401: {"description": "Authentication required"},
        403: {"description": "Administrator privileges required"},
    },
)
def get_sales_performance(
    start_date: datetime = Query(
        ...,
        description="Start of the reporting period."
    ), 
    end_date: datetime = Query(
        ...,
        description="End of the reporting period."
    ), 
    customer_id: Optional[int] = Query(
        default=None,
        gt=0,
        description="Filter report by customer ID."
    ), 
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Returns total sales volume and revenue within a date range, 
    optionally filtered by a specific customer.
    """
    
    if current_user.role != schemas.UserRole.ADMIN:
        raise HTTPException(
            status_code=403,
            detail="Only administrators can access reports."
        )
    
    if start_date > end_date:
        raise HTTPException(
            status_code=400,
            detail="start_date must be earlier than end_date."
        )
        
    # Base query for all sales within the date range
    query = db.query(models.Sale).options(
        joinedload(models.Sale.customer),
        joinedload(models.Sale.user),
    ).filter(
        models.Sale.sold_at.between(start_date, end_date)
    )
    
    # Apply optional customer filter
    if customer_id is not None:
        query = query.filter(models.Sale.customer_id == customer_id)
        
    sales = query.all()
    
    # Calculate metrics
    total_revenue = sum(sale.total_amount for sale in sales)
    total_sales_count = len(sales)
    average_sale = (
        total_revenue / total_sales_count
        if total_sales_count > 0
        else 0
    )
    
    report = schemas.SalesPerformanceResponse(
        start_date=start_date,
        end_date=end_date,
        customer_id=customer_id,
        total_sales_count=total_sales_count,
        total_revenue=total_revenue,
        average_sale=average_sale,
        sales_records=sales,
    )
    
    return responses.SuccessResponse(
        data=report
    )
 
 
# =================================================
# GET EXPIRING SOON
# =================================================
   
@router.get(
    "/expiring-soon",
    response_model=responses.SuccessResponse[List[schemas.ExpiringBatchResponse]],
    summary="Generate expiring inventory report",
    description=(
        "Returns inventory batches that will expire within the specified "
        "number of days. Results are ordered by expiration date so the "
        "most urgent batches appear first."
    ),
    responses={
        200: {"description": "Expiring inventory report generated successfully"},
        400: {"description": "Invalid number of days"},
        401: {"description": "Authentication required"},
        403: {"description": "Administrator privileges required"},
    },
)
def get_expiring_soon(
    days: int = Query(
        default=30,
        ge=1,
        le=365,
        description="Number of days ahead to search for expiring inventory."
    ), 
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Returns a list of batches nearing expiration, sorted by urgency.
    Defaults to 30 days if no threshold is provided.
    """
    
    if current_user.role != schemas.UserRole.ADMIN:
        raise HTTPException(
            status_code=403,
            detail="Only administrators can access reports."
        )
    
    today = date.today()
    threshold_date = today + timedelta(days=days)

    # 1. Query batches that:
    # - Have an expiration date
    # - Are not yet expired (expiration_date >= today)
    # - Expire within the threshold (expiration_date <= threshold_date)
    expiring_batches = db.query(models.InventoryBatch).options(
        joinedload(models.InventoryBatch.product),
        joinedload(models.InventoryBatch.supplier),
    ).filter(
        models.InventoryBatch.expiration_date.isnot(None),
        models.InventoryBatch.expiration_date >= today,
        models.InventoryBatch.expiration_date <= threshold_date,
        models.InventoryBatch.current_quantity > 0
    ).order_by(
        models.InventoryBatch.expiration_date.asc()
    ).all()

    # 2. Transform the data into the response format
    report = []
    for batch in expiring_batches:
        remaining = (batch.expiration_date - today).days
        
        report.append(
            schemas.ExpiringBatchResponse(
                batch_id=batch.id,
                product_id=batch.product_id,
                product_name=batch.product.name,
                batch_number=batch.batch_number,
                supplier=batch.supplier.name if batch.supplier else None,
                current_quantity=batch.current_quantity,
                cost_price=batch.cost_price,
                selling_price=batch.selling_price,
                expiration_date=batch.expiration_date,
                days_remaining=remaining,
            )
        )

    return responses.SuccessResponse(
        data=report
    )