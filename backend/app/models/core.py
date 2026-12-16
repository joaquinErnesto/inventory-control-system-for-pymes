from sqlalchemy import Column, Integer, String, Text, Boolean, Numeric, DateTime, Date, ForeignKey, select
from sqlalchemy.orm import column_property, relationship
from sqlalchemy.sql import func
from app.database import Base

# 1. Users Table
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    username = Column(String(50), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False) # 'admin' or 'employee'
    created_at = Column(DateTime, default=func.now())

    # Relationships
    sales = relationship("Sale", back_populates="user")
    batches_created = relationship("InventoryBatch", back_populates="created_by_user")
    losses_logged = relationship("LossLog", back_populates="user")
    transactions = relationship("InventoryTransaction", back_populates="user")


# 2. Categories Table
class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(Text, nullable=True)

    # Relationships
    products = relationship("Product", back_populates="category")


# 3. Suppliers Table
class Supplier(Base):
    __tablename__ = "suppliers"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(150), unique=True, nullable=False)
    contact_person = Column(String(100), nullable=True)
    phone = Column(String(50), nullable=True)
    email = Column(String(100), nullable=True)
    address = Column(Text, nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, default=func.now())

    # Relationships
    batches = relationship("InventoryBatch", back_populates="supplier")


# 4. Customers Table
class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(150), nullable=False)
    identification_number = Column(String(50), unique=True, nullable=True)
    phone = Column(String(50), nullable=True)
    email = Column(String(100), nullable=True)
    address = Column(Text, nullable=True)
    created_at = Column(DateTime, default=func.now())

    # Relationships
    sales = relationship("Sale", back_populates="customer")


# 5. Products Table
class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    category_id = Column(Integer, ForeignKey("categories.id", ondelete="RESTRICT"), nullable=False)
    name = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    sku_or_barcode = Column(String(50), unique=True, nullable=True)
    unit_of_measure = Column(String(20), nullable=False, default="Units")
    base_price = Column(Numeric(10, 2), nullable=False, default=0.00)
    min_stock_threshold = Column(Integer, nullable=False, default=5)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, default=func.now())

    # Relationships
    category = relationship("Category", back_populates="products")
    batches = relationship("InventoryBatch", back_populates="product")
    sale_items = relationship("SaleItem", back_populates="product")
    transactions = relationship("InventoryTransaction", back_populates="product")


# 6. Inventory Batches Table
class InventoryBatch(Base):
    __tablename__ = "inventory_batches"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="RESTRICT"), index=True, nullable=False)
    supplier_id = Column(Integer, ForeignKey("suppliers.id", ondelete="SET NULL"), nullable=True)
    created_by_user_id = Column(Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    batch_number = Column(String(50), nullable=True)
    initial_quantity = Column(Integer, nullable=False)
    current_quantity = Column(Integer, nullable=False)
    cost_price = Column(Numeric(10, 2), nullable=False)
    selling_price = Column(Numeric(10, 2), nullable=False)
    expiration_date = Column(Date, nullable=True)
    notes = Column(Text, nullable=True)
    received_date = Column(DateTime, default=func.now())

    # Relationships
    product = relationship("Product", back_populates="batches")
    supplier = relationship("Supplier", back_populates="batches")
    created_by_user = relationship("User", back_populates="batches_created")
    sale_items = relationship("SaleItem", back_populates="batch")
    loss_logs = relationship("LossLog", back_populates="batch")
    transactions = relationship("InventoryTransaction", back_populates="batch", cascade="all, delete-orphan", passive_deletes=True)

    # B3: display names resolved by the backend joins.
    @property
    def product_name(self):
        return self.product.name

    @property
    def supplier_name(self):
        return self.supplier.name if self.supplier else None


# D-05/B1: product stock is the sum of the remaining quantity of all its
# batches, the same definition used by the low-stock report and by sales.
# Expired batches still count because the system keeps selling them (FEFO).
Product.stock = column_property(
    select(func.coalesce(func.sum(InventoryBatch.current_quantity), 0))
    .where(InventoryBatch.product_id == Product.id)
    .correlate_except(InventoryBatch)
    .scalar_subquery()
)


# 7. Sales Table
class Sale(Base):
    __tablename__ = "sales"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id", ondelete="SET NULL"), nullable=True)
    total_amount = Column(Numeric(10, 2), nullable=False, default=0.00)
    payment_method = Column(String(50), nullable=False, default="Cash")
    payment_status = Column(String(20), nullable=False, default="Paid")
    sold_at = Column(DateTime, default=func.now(), index=True)

    # Relationships
    user = relationship("User", back_populates="sales")
    customer = relationship("Customer", back_populates="sales")
    items = relationship("SaleItem", back_populates="sale", cascade="all, delete-orphan")
    transactions = relationship("InventoryTransaction", back_populates="sale")

    # B3: display names resolved by the backend joins.
    @property
    def customer_name(self):
        return self.customer.name if self.customer else None

    @property
    def employee_username(self):
        return self.user.username


# 8. Sale Items Table
class SaleItem(Base):
    __tablename__ = "sale_items"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    sale_id = Column(Integer, ForeignKey("sales.id", ondelete="CASCADE"), nullable=False)
    batch_id = Column(Integer, ForeignKey("inventory_batches.id", ondelete="RESTRICT"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="RESTRICT"), nullable=False)
    quantity_sold = Column(Integer, nullable=False)
    unit_price = Column(Numeric(10, 2), nullable=False)

    # Relationships
    sale = relationship("Sale", back_populates="items")
    batch = relationship("InventoryBatch", back_populates="sale_items")
    product = relationship("Product", back_populates="sale_items")


# 9. Loss Logs Table
class LossLog(Base):
    __tablename__ = "loss_logs"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    batch_id = Column(Integer, ForeignKey("inventory_batches.id", ondelete="RESTRICT"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    quantity_lost = Column(Integer, nullable=False)
    reason = Column(String(50), nullable=False)
    logged_at = Column(DateTime, default=func.now())
    notes = Column(Text, nullable=True)

    # Relationships
    batch = relationship("InventoryBatch", back_populates="loss_logs")
    user = relationship("User", back_populates="losses_logged")
    transactions = relationship("InventoryTransaction", back_populates="loss")

    # B3: display names resolved by the backend joins.
    @property
    def product_name(self):
        return self.batch.product.name

    @property
    def batch_number(self):
        return self.batch.batch_number

    @property
    def username(self):
        return self.user.username


# 10. Inventory Transactions Table
# ==================================================
class InventoryTransaction(Base):
    __tablename__ = "inventory_transactions"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="RESTRICT"), nullable=False)
    batch_id = Column(Integer, ForeignKey("inventory_batches.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    quantity_changed = Column(Integer, nullable=False)
    transaction_type = Column(String(20), nullable=False) # 'IN', 'OUT', 'LOSS', 'ADJUSTMENT'
    sale_id = Column(Integer, ForeignKey("sales.id", ondelete="SET NULL"), nullable=True)
    loss_id = Column(Integer, ForeignKey("loss_logs.id", ondelete="SET NULL"), nullable=True)
    notes = Column(Text, nullable=True)
    performed_at = Column(DateTime, default=func.now(), index=True)

    # Relationships
    product = relationship("Product", back_populates="transactions")
    batch = relationship("InventoryBatch", back_populates="transactions")
    user = relationship("User", back_populates="transactions")
    sale = relationship("Sale", back_populates="transactions")
    loss = relationship("LossLog", back_populates="transactions")

    # B3: display names resolved by the backend joins.
    @property
    def product_name(self):
        return self.product.name

    @property
    def batch_number(self):
        return self.batch.batch_number

    @property
    def username(self):
        return self.user.username


# ==================================================
# B7: CATALOG AGGREGATES
# ==================================================

# Products belonging to a category, including inactive ones, so the count
# matches the rows that block deleting the category.
Category.product_count = column_property(
    select(func.count(Product.id))
    .where(Product.category_id == Category.id)
    .correlate_except(Product)
    .scalar_subquery()
)

Supplier.batch_count = column_property(
    select(func.count(InventoryBatch.id))
    .where(InventoryBatch.supplier_id == Supplier.id)
    .correlate_except(InventoryBatch)
    .scalar_subquery()
)

Supplier.last_entry_at = column_property(
    select(func.max(InventoryBatch.received_date))
    .where(InventoryBatch.supplier_id == Supplier.id)
    .correlate_except(InventoryBatch)
    .scalar_subquery()
)

# All registered sales count as purchases, whatever their payment status,
# because the system keeps them as the customer's commercial history.
Customer.purchase_count = column_property(
    select(func.count(Sale.id))
    .where(Sale.customer_id == Customer.id)
    .correlate_except(Sale)
    .scalar_subquery()
)

Customer.last_purchase_at = column_property(
    select(func.max(Sale.sold_at))
    .where(Sale.customer_id == Customer.id)
    .correlate_except(Sale)
    .scalar_subquery()
)

Customer.total_purchased = column_property(
    select(func.coalesce(func.sum(Sale.total_amount), 0))
    .where(Sale.customer_id == Customer.id)
    .correlate_except(Sale)
    .scalar_subquery()
)