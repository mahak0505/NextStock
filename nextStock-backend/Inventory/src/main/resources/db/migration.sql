-- NexStock Phase 1 Database Migration (Idempotent)
-- Target schema: inventory_management (MySQL 8.0, InnoDB, utf8mb4_0900_ai_ci)
-- Aligned with existing INT primary/foreign keys and planned JPA entities.

CREATE TABLE IF NOT EXISTS customers (
    customer_id INT NOT NULL AUTO_INCREMENT,
    user_id INT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NULL,
    address VARCHAR(255) NULL,
    city VARCHAR(100) NULL,
    state VARCHAR(100) NULL,
    postal_code VARCHAR(20) NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS carts (
    cart_id INT NOT NULL AUTO_INCREMENT,
    user_id INT NOT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (cart_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS cart_items (
    cart_item_id INT NOT NULL AUTO_INCREMENT,
    cart_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    PRIMARY KEY (cart_item_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS orders (
    order_id INT NOT NULL AUTO_INCREMENT,
    order_number VARCHAR(40) NOT NULL,
    customer_id INT NOT NULL,
    sale_id INT NULL,
    status VARCHAR(30) NOT NULL,
    payment_status VARCHAR(30) NOT NULL,
    total_amount DECIMAL(12,2) NOT NULL,
    shipping_name VARCHAR(100) NOT NULL,
    shipping_phone VARCHAR(20) NOT NULL,
    shipping_address VARCHAR(255) NOT NULL,
    shipping_city VARCHAR(100) NOT NULL,
    shipping_state VARCHAR(100) NOT NULL,
    shipping_postal_code VARCHAR(20) NOT NULL,
    notes VARCHAR(255) NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS order_items (
    order_item_id INT NOT NULL AUTO_INCREMENT,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL,
    PRIMARY KEY (order_item_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS payments (
    payment_id INT NOT NULL AUTO_INCREMENT,
    order_id INT NOT NULL,
    razorpay_order_id VARCHAR(100) NOT NULL,
    razorpay_payment_id VARCHAR(100) NULL,
    razorpay_signature VARCHAR(255) NULL,
    amount DECIMAL(12,2) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    status VARCHAR(30) NOT NULL,
    payment_method VARCHAR(50) NULL,
    failure_reason VARCHAR(255) NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (payment_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

DROP PROCEDURE IF EXISTS nexstock_add_unique_if_missing;
DROP PROCEDURE IF EXISTS nexstock_add_fk_if_missing;

DELIMITER $$

CREATE PROCEDURE nexstock_add_unique_if_missing(
    IN p_table_name VARCHAR(64),
    IN p_constraint_name VARCHAR(64),
    IN p_columns VARCHAR(255)
)
BEGIN
    DECLARE v_constraint_exists INT DEFAULT 0;
    DECLARE v_index_exists INT DEFAULT 0;

    SELECT COUNT(*)
    INTO v_constraint_exists
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE()
      AND TABLE_NAME = p_table_name
      AND CONSTRAINT_NAME = p_constraint_name;

    SELECT COUNT(*)
    INTO v_index_exists
    FROM (
        SELECT INDEX_NAME
        FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = p_table_name
          AND NON_UNIQUE = 0
        GROUP BY INDEX_NAME
        HAVING LOWER(GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX SEPARATOR ','))
             = LOWER(REPLACE(REPLACE(p_columns, '`', ''), ' ', ''))
    ) AS existing_unique_indexes;

    IF v_constraint_exists = 0 AND v_index_exists = 0 THEN
        SET @ddl = CONCAT(
            'ALTER TABLE `', p_table_name, '` ',
            'ADD CONSTRAINT `', p_constraint_name, '` UNIQUE (', p_columns, ')'
        );
        PREPARE stmt FROM @ddl;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END$$

CREATE PROCEDURE nexstock_add_fk_if_missing(
    IN p_table_name VARCHAR(64),
    IN p_constraint_name VARCHAR(64),
    IN p_column_name VARCHAR(64),
    IN p_ref_table VARCHAR(64),
    IN p_ref_column VARCHAR(64)
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;

    SELECT COUNT(*)
    INTO v_exists
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE()
      AND TABLE_NAME = p_table_name
      AND CONSTRAINT_NAME = p_constraint_name
      AND CONSTRAINT_TYPE = 'FOREIGN KEY';

    IF v_exists = 0 THEN
        SET @ddl = CONCAT(
            'ALTER TABLE `', p_table_name, '` ',
            'ADD CONSTRAINT `', p_constraint_name, '` ',
            'FOREIGN KEY (`', p_column_name, '`) ',
            'REFERENCES `', p_ref_table, '` (`', p_ref_column, '`)'
        );
        PREPARE stmt FROM @ddl;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END$$

DELIMITER ;

-- Unique constraints
CALL nexstock_add_unique_if_missing('customers', 'uk_customers_user', '`user_id`');
CALL nexstock_add_unique_if_missing('carts', 'uk_carts_user', '`user_id`');
CALL nexstock_add_unique_if_missing('cart_items', 'uk_cart_product', '`cart_id`, `product_id`');
CALL nexstock_add_unique_if_missing('orders', 'uk_orders_number', '`order_number`');
CALL nexstock_add_unique_if_missing('orders', 'uk_orders_sale', '`sale_id`');
CALL nexstock_add_unique_if_missing('payments', 'uk_payments_rzp_order', '`razorpay_order_id`');
CALL nexstock_add_unique_if_missing('payments', 'uk_payments_rzp_payment', '`razorpay_payment_id`');

-- Foreign keys
CALL nexstock_add_fk_if_missing('customers', 'fk_customers_user', 'user_id', 'users', 'user_id');
CALL nexstock_add_fk_if_missing('carts', 'fk_carts_user', 'user_id', 'users', 'user_id');
CALL nexstock_add_fk_if_missing('cart_items', 'fk_cart_items_cart', 'cart_id', 'carts', 'cart_id');
CALL nexstock_add_fk_if_missing('cart_items', 'fk_cart_items_product', 'product_id', 'products', 'product_id');
CALL nexstock_add_fk_if_missing('orders', 'fk_orders_customer', 'customer_id', 'customers', 'customer_id');
CALL nexstock_add_fk_if_missing('orders', 'fk_orders_sale', 'sale_id', 'sales', 'sale_id');
CALL nexstock_add_fk_if_missing('order_items', 'fk_order_items_order', 'order_id', 'orders', 'order_id');
CALL nexstock_add_fk_if_missing('order_items', 'fk_order_items_product', 'product_id', 'products', 'product_id');
CALL nexstock_add_fk_if_missing('payments', 'fk_payments_order', 'order_id', 'orders', 'order_id');

-- Clean up helper procedures
DROP PROCEDURE IF EXISTS nexstock_add_unique_if_missing;
DROP PROCEDURE IF EXISTS nexstock_add_fk_if_missing;

-- Idempotent customer backfill for existing CUSTOMER users (never overwrites or duplicates)
INSERT INTO customers (user_id, full_name, email, is_active, created_at, updated_at)
SELECT u.user_id, u.name, u.email, 1, NOW(), NOW()
FROM users u
WHERE u.role = 'CUSTOMER'
  AND NOT EXISTS (
      SELECT 1 FROM customers c WHERE c.user_id = u.user_id
  );
