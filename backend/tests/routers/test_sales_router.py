from datetime import datetime
from decimal import Decimal

from app.models.core import (
    InventoryBatch,
    InventoryTransaction,
)
from app.schemas.core import (
    InventoryBatchCreate,
    PaymentMethod,
    PaymentStatus,
)

from app.services.inventory_batch_service import (
    receive_inventory_batch,
)


# ==================================================
# PROCESS SALE SUCCESS
# ==================================================

def test_process_sale_success(
    client,
    admin_token,
    user_factory,
    product_factory,
    supplier_factory,
    db,
):

    admin = user_factory(role="admin")

    product = product_factory()

    supplier = supplier_factory()

    batch = receive_inventory_batch(
        db=db,
        current_user=admin,
        batch=InventoryBatchCreate(
            product_id=product.id,
            supplier_id=supplier.id,
            batch_number="SALE-001",
            initial_quantity=100,
            cost_price=Decimal("5.00"),
            selling_price=Decimal("10.00"),
        ),
    )

    response = client.post(
        "/api/v1/sales/",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
        json={
            "customer_id": None,
            "payment_method": "Cash",
            "payment_status": "Paid",
            "items": [
                {
                    "product_id": product.id,
                    "quantity_sold": 5,
                    "unit_price": "10.00",
                }
            ],
        },
    )

    assert response.status_code == 201

    body = response.json()

    assert body["success"] is True
    assert body["message"] == "Sale processed successfully"
    assert body["data"]["total_amount"] == "50.00"
    # B3: walk-in customer is null and the cashier comes from the token's user.
    assert body["data"]["customer_name"] is None
    assert body["data"]["employee_username"] == "admin_test"
    assert body["data"]["items"][0]["batch_id"] == batch.id


# ==================================================
# PROCESS SALE UPDATES INVENTORY
# ==================================================

def test_process_sale_updates_inventory(
    client,
    admin_token,
    user_factory,
    product_factory,
    supplier_factory,
    db,
):

    admin = user_factory(role="admin")

    product = product_factory()

    supplier = supplier_factory()

    batch = receive_inventory_batch(
        db=db,
        current_user=admin,
        batch=InventoryBatchCreate(
            product_id=product.id,
            supplier_id=supplier.id,
            batch_number="SALE-002",
            initial_quantity=100,
            cost_price=Decimal("5.00"),
            selling_price=Decimal("10.00"),
        ),
    )

    response = client.post(
        "/api/v1/sales/",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
        json={
            "customer_id": None,
            "payment_method": "Cash",
            "payment_status": "Paid",
            "items": [
                {
                    "product_id": product.id,
                    "quantity_sold": 25,
                    "unit_price": "10.00",
                }
            ],
        },
    )

    assert response.status_code == 201

    db.refresh(batch)

    assert batch.current_quantity == 75


# ==================================================
# PROCESS SALE CREATES TRANSACTIONS
# ==================================================

def test_process_sale_creates_transactions(
    client,
    admin_token,
    user_factory,
    product_factory,
    supplier_factory,
    db,
):

    admin = user_factory(role="admin")

    product = product_factory()

    supplier = supplier_factory()

    receive_inventory_batch(
        db=db,
        current_user=admin,
        batch=InventoryBatchCreate(
            product_id=product.id,
            supplier_id=supplier.id,
            batch_number="SALE-003",
            initial_quantity=50,
            cost_price=Decimal("5.00"),
            selling_price=Decimal("10.00"),
        ),
    )

    before = db.query(
        InventoryTransaction
    ).count()

    response = client.post(
        "/api/v1/sales/",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
        json={
            "customer_id": None,
            "payment_method": "Cash",
            "payment_status": "Paid",
            "items": [
                {
                    "product_id": product.id,
                    "quantity_sold": 5,
                    "unit_price": "10.00",
                }
            ],
        },
    )

    assert response.status_code == 201

    after = db.query(
        InventoryTransaction
    ).count()

    # Initial IN + OUT transaction
    assert after == before + 1


# ==================================================
# PROCESS SALE RETURNS CORRECT TOTAL
# ==================================================

def test_process_sale_returns_total_amount(
    client,
    admin_token,
    user_factory,
    product_factory,
    supplier_factory,
    db,
):

    admin = user_factory(role="admin")

    product = product_factory()

    supplier = supplier_factory()

    receive_inventory_batch(
        db=db,
        current_user=admin,
        batch=InventoryBatchCreate(
            product_id=product.id,
            supplier_id=supplier.id,
            batch_number="SALE-004",
            initial_quantity=100,
            cost_price=Decimal("5.00"),
            selling_price=Decimal("20.00"),
        ),
    )

    response = client.post(
        "/api/v1/sales/",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
        json={
            "customer_id": None,
            "payment_method": "Cash",
            "payment_status": "Paid",
            "items": [
                {
                    "product_id": product.id,
                    "quantity_sold": 4,
                    "unit_price": "20.00",
                }
            ],
        },
    )

    assert response.status_code == 201

    assert (
        response.json()["data"]["total_amount"]
        == "80.00"
    )


# ==================================================
# PROCESS SALE UNAUTHORIZED
# ==================================================

def test_process_sale_unauthorized(
    client,
    product_factory,
):

    product = product_factory()

    response = client.post(
        "/api/v1/sales/",
        json={
            "customer_id": None,
            "payment_method": "Cash",
            "payment_status": "Paid",
            "items": [
                {
                    "product_id": product.id,
                    "quantity_sold": 1,
                    "unit_price": "10.00",
                }
            ],
        },
    )

    assert response.status_code == 401

    assert response.json()["success"] is False


# ==================================================
# PROCESS SALE INVALID CUSTOMER
# ==================================================

def test_process_sale_invalid_customer(
    client,
    admin_token,
    user_factory,
    product_factory,
    supplier_factory,
    db,
):

    admin = user_factory(role="admin")

    product = product_factory()

    supplier = supplier_factory()

    receive_inventory_batch(
        db=db,
        current_user=admin,
        batch=InventoryBatchCreate(
            product_id=product.id,
            supplier_id=supplier.id,
            batch_number="SALE-005",
            initial_quantity=100,
            cost_price=Decimal("5.00"),
            selling_price=Decimal("10.00"),
        ),
    )

    response = client.post(
        "/api/v1/sales/",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
        json={
            "customer_id": 999999,
            "payment_method": "Cash",
            "payment_status": "Paid",
            "items": [
                {
                    "product_id": product.id,
                    "quantity_sold": 1,
                    "unit_price": "10.00",
                }
            ],
        },
    )

    assert response.status_code == 400

    assert response.json()["success"] is False


# ==================================================
# PROCESS SALE INSUFFICIENT STOCK
# ==================================================

def test_process_sale_insufficient_stock(
    client,
    admin_token,
    user_factory,
    product_factory,
    supplier_factory,
    db,
):

    admin = user_factory(role="admin")

    product = product_factory()

    supplier = supplier_factory()

    receive_inventory_batch(
        db=db,
        current_user=admin,
        batch=InventoryBatchCreate(
            product_id=product.id,
            supplier_id=supplier.id,
            batch_number="SALE-006",
            initial_quantity=5,
            cost_price=Decimal("5.00"),
            selling_price=Decimal("10.00"),
        ),
    )

    response = client.post(
        "/api/v1/sales/",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
        json={
            "customer_id": None,
            "payment_method": "Cash",
            "payment_status": "Paid",
            "items": [
                {
                    "product_id": product.id,
                    "quantity_sold": 20,
                    "unit_price": "10.00",
                }
            ],
        },
    )

    assert response.status_code == 400

    assert response.json()["success"] is False


# ==================================================
# PROCESS SALE VALIDATION ERROR
# ==================================================

def test_process_sale_validation_error(
    client,
    admin_token,
):

    response = client.post(
        "/api/v1/sales/",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
        json={},
    )

    assert response.status_code == 422

    body = response.json()

    assert body["success"] is False
    assert body["message"] == "Validation error."


# ==================================================
# GET SALES SUCCESS
# ==================================================

def test_get_sales_success(
    client,
    admin_token,
    sale_factory,
):

    sale_factory()
    sale_factory()
    sale_factory()

    response = client.get(
        "/api/v1/sales/",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
    )

    assert response.status_code == 200

    body = response.json()

    assert body["success"] is True

    assert len(body["data"]) == 3

    # B3: the list resolves customer and cashier display names.
    for row in body["data"]:
        assert isinstance(row["customer_name"], str) and row["customer_name"]
        assert isinstance(row["employee_username"], str) and row["employee_username"]


# ==================================================
# GET SALES REQUIRES AUTHENTICATION
# ==================================================

def test_get_sales_requires_authentication(
    client,
):

    response = client.get(
        "/api/v1/sales/",
    )

    assert response.status_code == 401

    assert response.json()["success"] is False


# ==================================================
# GET SALES EMPTY DATABASE
# ==================================================

def test_get_sales_empty_database(
    client,
    admin_token,
):

    response = client.get(
        "/api/v1/sales/",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
    )

    assert response.status_code == 200

    body = response.json()

    assert body["success"] is True

    assert body["data"] == []

    assert body["pagination"]["total_items"] == 0


# ==================================================
# GET SALES SORTED BY TOTAL
# ==================================================

def test_get_sales_sort_by_total_amount(
    client,
    admin_token,
    sale_factory,
):

    sale_factory(total_amount=Decimal("50.00"))

    sale_factory(total_amount=Decimal("150.00"))

    sale_factory(total_amount=Decimal("100.00"))

    response = client.get(
        "/api/v1/sales/?sort=total_amount&order=asc",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
    )

    assert response.status_code == 200

    totals = [
        Decimal(sale["total_amount"])
        for sale in response.json()["data"]
    ]

    assert totals == sorted(totals)


# ==================================================
# GET SALES SORTED BY DATE
# ==================================================

def test_get_sales_sort_by_date(
    client,
    admin_token,
    sale_factory,
):

    sale_factory()
    sale_factory()
    sale_factory()

    response = client.get(
        "/api/v1/sales/?sort=sold_at&order=desc",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
    )

    assert response.status_code == 200

    body = response.json()

    assert len(body["data"]) == 3


# ==================================================
# GET SALE SUCCESS
# ==================================================

def test_get_sale_success(
    client,
    admin_token,
    sale_item_factory,
):

    item = sale_item_factory()

    sale = item.sale

    response = client.get(
        f"/api/v1/sales/{sale.id}",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
    )

    assert response.status_code == 200

    body = response.json()

    assert body["success"] is True

    assert body["data"]["id"] == sale.id

    assert body["data"]["total_amount"] == str(
        sale.total_amount
    )


# ==================================================
# GET SALE NOT FOUND
# ==================================================

def test_get_sale_not_found(
    client,
    admin_token,
):

    response = client.get(
        "/api/v1/sales/999999",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
    )

    assert response.status_code == 404

    assert response.json()["success"] is False

    assert (
        response.json()["message"]
        == "Sale not found."
    )


# ==================================================
# GET SALE REQUIRES AUTHENTICATION
# ==================================================

def test_get_sale_requires_authentication(
    client,
):

    response = client.get(
        "/api/v1/sales/1",
    )

    assert response.status_code == 401

    assert response.json()["success"] is False


# ==================================================
# GET SALE CONTAINS ITEMS
# ==================================================

def test_get_sale_contains_items(
    client,
    admin_token,
    sale_item_factory,
):

    item = sale_item_factory()

    sale = item.sale

    response = client.get(
        f"/api/v1/sales/{sale.id}",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
    )

    assert response.status_code == 200

    items = response.json()["data"]["items"]

    assert len(items) == 1

    assert items[0]["product_id"] == item.product_id

    assert items[0]["batch_id"] == item.batch_id

    assert items[0]["quantity_sold"] == item.quantity_sold


# ==================================================
# GET SALE WITHOUT CUSTOMER
# ==================================================

def test_get_sale_without_customer(
    client,
    admin_token,
    db,
    user_factory,
    sale_item_factory,
):

    item = sale_item_factory()

    sale = item.sale

    sale.customer_id = None

    db.commit()

    db.refresh(sale)

    response = client.get(
        f"/api/v1/sales/{sale.id}",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
    )

    assert response.status_code == 200

    body = response.json()["data"]

    assert body["customer_id"] is None

    assert body["customer_name"] is None


# ==================================================
# GET SALES LIMIT
# ==================================================

def test_get_sales_limit(
    client,
    admin_token,
    sale_factory,
):

    for _ in range(5):
        sale_factory()

    response = client.get(
        "/api/v1/sales/?limit=2",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
    )

    assert response.status_code == 200

    body = response.json()

    assert len(body["data"]) == 2

    assert body["pagination"]["page_size"] == 2


# ==================================================
# GET SALES SKIP
# ==================================================

def test_get_sales_skip(
    client,
    admin_token,
    sale_factory,
):

    for _ in range(5):
        sale_factory()

    response = client.get(
        "/api/v1/sales/?skip=2&limit=2",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
    )

    assert response.status_code == 200

    body = response.json()

    assert len(body["data"]) == 2

    assert body["pagination"]["page"] == 2


# ==================================================
# GET SALES PAGINATION METADATA
# ==================================================

def test_get_sales_pagination_metadata(
    client,
    admin_token,
    sale_factory,
):

    for _ in range(3):
        sale_factory()

    response = client.get(
        "/api/v1/sales/?limit=2",
        headers={
            "Authorization": f"Bearer {admin_token}"
        },
    )

    assert response.status_code == 200

    pagination = response.json()["pagination"]

    assert pagination["total_items"] == 3

    assert pagination["page_size"] == 2

    assert pagination["total_pages"] == 2

    assert pagination["has_next"] is True

    assert pagination["has_previous"] is False

# ==================================================
# B5: SALES FILTERS
# ==================================================

def test_get_sales_filters_by_customer(
    client,
    admin_headers,
    sale_factory,
    customer_factory,
):
    """
    B5: customer_id returns only the sales of that customer.
    """

    chosen_customer = customer_factory()

    other_customer = customer_factory()

    sale_factory(customer=chosen_customer)

    sale_factory(customer=other_customer)

    sale_factory(customer=other_customer)

    response = client.get(
        f"/api/v1/sales/?customer_id={chosen_customer.id}",
        headers=admin_headers,
    )

    assert response.status_code == 200

    rows = response.json()["data"]

    assert len(rows) == 1

    assert rows[0]["customer_id"] == chosen_customer.id


def test_get_sales_filters_by_payment_method_and_status(
    client,
    admin_headers,
    sale_factory,
):
    """
    B5: payment_method and payment_status combine as server filters.
    """

    sale_factory(
        payment_method=PaymentMethod.CARD,
        payment_status=PaymentStatus.PAID,
    )

    sale_factory(
        payment_method=PaymentMethod.CARD,
        payment_status=PaymentStatus.PENDING,
    )

    sale_factory(
        payment_method=PaymentMethod.CASH,
        payment_status=PaymentStatus.PAID,
    )

    response = client.get(
        "/api/v1/sales/?payment_method=Card&payment_status=Paid",
        headers=admin_headers,
    )

    assert response.status_code == 200

    rows = response.json()["data"]

    assert len(rows) == 1

    assert rows[0]["payment_method"] == "Card"

    assert rows[0]["payment_status"] == "Paid"


def test_get_sales_filters_by_cashier(
    client,
    admin_headers,
    sale_factory,
    user_factory,
):
    """
    B5: user_id returns only the sales registered by that cashier.
    """

    cashier = user_factory()

    other_cashier = user_factory()

    sale_factory(user=cashier)

    sale_factory(user=other_cashier)

    response = client.get(
        f"/api/v1/sales/?user_id={cashier.id}",
        headers=admin_headers,
    )

    assert response.status_code == 200

    rows = response.json()["data"]

    assert len(rows) == 1

    assert rows[0]["user_id"] == cashier.id


def test_get_sales_filters_by_date_range(
    client,
    admin_headers,
    sale_factory,
):
    """
    B5: start_date and end_date bound sold_at inclusively.
    """

    sale_factory(sold_at=datetime(2026, 12, 1, 10, 0, 0))

    target = sale_factory(sold_at=datetime(2026, 12, 10, 10, 0, 0))

    sale_factory(sold_at=datetime(2026, 12, 20, 10, 0, 0))

    response = client.get(
        "/api/v1/sales/?start_date=2026-12-05T00:00:00"
        "&end_date=2026-12-15T23:59:59",
        headers=admin_headers,
    )

    assert response.status_code == 200

    rows = response.json()["data"]

    assert len(rows) == 1

    assert rows[0]["id"] == target.id


def test_get_sales_filter_end_date_before_start_date_returns_400(
    client,
    admin_headers,
    sale_factory,
):
    """
    B5: an inverted range is a client error, not an empty page.
    """

    sale_factory()

    response = client.get(
        "/api/v1/sales/?start_date=2026-12-20T00:00:00"
        "&end_date=2026-12-01T00:00:00",
        headers=admin_headers,
    )

    assert response.status_code == 400

    body = response.json()

    assert body["success"] is False

    assert body["message"] == (
        "start_date must be earlier than or equal to end_date."
    )


def test_get_sales_filter_invalid_payment_method_returns_422(
    client,
    admin_headers,
    sale_factory,
):
    """
    B5: unknown enum values are rejected with the standard 422 envelope.
    """

    sale_factory()

    response = client.get(
        "/api/v1/sales/?payment_method=Crypto",
        headers=admin_headers,
    )

    assert response.status_code == 422

    body = response.json()

    assert body["message"] == "Validation error."

    assert len(body["errors"]) >= 1
