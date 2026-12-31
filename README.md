# 📦 NexStock – Retail Management & E-Commerce Platform

## Overview

NexStock is a full-stack **Retail Management and E-Commerce Platform** designed to streamline retail operations and provide a seamless online shopping experience.

The platform combines inventory management, sales and purchase operations, demand forecasting, business analytics, and an AI-powered inventory assistant with a customer-facing storefront. Retailers can manage their products, stock, and business operations, while customers can browse products, manage shopping carts, place orders, and make secure payments through Razorpay.ity, order management, and online payment integration.

---

## ✨ Features

### 1. Retail & Inventory Management
- Product and category management
- Inventory and stock quantity tracking
- Stock transaction history
- Supplier management
- Sales and sale-item management
- Purchase order management
- Low-stock alerts
- Restock recommendations

### 2. Demand Forecasting
- Moving Average forecasting
- Weighted Moving Average forecasting
- Historical sales-based demand estimation
- Future inventory requirement planning
- Reorder recommendations

### 3. Dashboard & Business Analytics
- Business overview dashboard
- Sales and revenue analytics
- Inventory insights
- Forecasting and stock planning information

### 4. Customer E-Commerce Storefront
- Customer registration and login
- Browse and search products
- Product details and availability
- Shopping cart management
- Add, update, and remove cart items
- Checkout and shipping information
- Order placement and order history
- Order details and customer profile management

### 5. Payment Integration
- Razorpay payment gateway integration
- Payment order creation
- Server-side payment signature verification
- Payment and order status management
- Razorpay test-mode payment support

### 6. Authentication & Role-Based Access Control
- JWT-based authentication
- Role-based authorization
- Support for ADMIN, INVENTORY_MANAGER, SUPPLIER, and CUSTOMER roles
- Protected REST APIs
- Role-specific access to retail management and customer functionalities

### 7. AI-Powered Inventory Assistant
- AI-powered conversational inventory assistant
- Natural language queries for inventory and business information
- Tool-based access to relevant inventory and sales data
- AI-assisted business information and report summarization
NexStock uses JWT authentication and Spring Security to control access based on user roles.

| Role | Responsibilities |
|---|---|
| ADMIN | Full administrative access |
| INVENTORY_MANAGER | Inventory and business operations |
| SUPPLIER | Supplier-specific access |
| CUSTOMER | Storefront, cart, orders and profile |

### 7. AI Inventory Assistant
- AI-powered inventory assistance
- Inventory and business-related queries
- Integration with an LLM through the Groq API

---

## 🛠️ Technology Stack

| Component | Technologies |
|---|---|
| Backend | Java, Spring Boot |
| Backend Security | Spring Security, JWT |
| Persistence | Spring Data JPA, Hibernate |
| API | REST APIs |
| Frontend | React.js, JavaScript |
| Frontend Build Tool | Vite |
| HTTP Client | Axios |
| Data Visualization | Recharts |
| Database | MySQL |
| Payment Gateway | Razorpay |
| AI Integration | Spring AI, Groq API |
| Build Tool | Maven |
| Version Control | Git, GitHub |

---

## 🏗️ System Architecture

NexStock follows a modular monolithic architecture,
integrating retail management and customer e-commerce
functionalities within a single Spring Boot backend.

### High-Level Architecture

```mermaid
flowchart TB
    U[Users: Admin, Inventory Manager, Supplier, Customer]

    U --> FE[React Frontend]
    FE --> API[Spring Boot REST API]
    API --> SEC[Spring Security - JWT and RBAC]

    SEC --> INV[Inventory Management]
    SEC --> PROD[Product and Category Management]
    SEC --> SALES[Sales Management]
    SEC --> PO[Purchase Order Management]
    SEC --> FORECAST[Demand Forecasting]
    SEC --> ANALYTICS[Dashboard and Analytics]
    SEC --> STORE[Customer Store and Cart]
    SEC --> ORDER[Order and Payment Management]
    SEC --> AI[AI Inventory Assistant]

    INV --> DB[(MySQL Database)]
    PROD --> DB
    SALES --> DB
    PO --> DB
    FORECAST --> DB
    ANALYTICS --> DB
    STORE --> DB
    ORDER --> DB
    AI --> DB

    ORDER --> RZ[Razorpay Gateway]
    AI --> GROQ[Groq API]
```

### Backend Layered Architecture

The backend follows a layered structure to separate API handling, business logic, and database operations.

```mermaid
flowchart TD
    A[HTTP Request] --> B[Controller Layer]
    B --> C[Service Layer]
    C --> D[Repository Layer]
    D --> E[(MySQL Database)]

    C --> F[Business Logic and Validation]
    F --> D
```

- **Controller Layer:** Handles incoming HTTP requests and returns API responses.
- **Service Layer:** Implements business logic, validations, and transaction handling.
- **Repository Layer:** Performs database operations using Spring Data JPA.
- **Entity Layer:** Represents database tables and relationships.
- **Security Layer:** Handles JWT authentication and role-based authorization.

### Main Functional Modules

| Module | Responsibility |
|---|---|
| Authentication & RBAC | Login, JWT authentication and access control |
| Products & Categories | Product catalogue management |
| Inventory | Stock tracking and stock transactions |
| Suppliers | Supplier information management |
| Sales | Sales records and sale items |
| Procurement | Purchase order management |
| Forecasting | Demand estimation and restock recommendations |
| Analytics | Business metrics and reporting |
| Customer Store | Product browsing and shopping cart |
| Orders & Payments | Checkout, order management and Razorpay integration |
| AI Assistant | Inventory-related assistance |

---

## 🗄️ Database Design

NexStock uses MySQL as its relational database, with Spring Data JPA and Hibernate for persistence.

### Simplified Core Database Relationships

The following diagram illustrates the main customer shopping and order relationships.

```mermaid
erDiagram
    USER ||--o| CUSTOMER : "has customer profile"
    CUSTOMER ||--o| CART : owns
    CART ||--o{ CART_ITEM : contains
    PRODUCT ||--o{ CART_ITEM : referenced_by
    CUSTOMER ||--o{ ORDERS : places
    ORDERS ||--o{ ORDER_ITEM : contains
    PRODUCT ||--o{ ORDER_ITEM : referenced_by
    ORDERS ||--o{ PAYMENT : has

    USER {
        int user_id PK
        string name
        string email
        string password
        string role
    }

    CUSTOMER {
        int customer_id PK
        int user_id FK
    }

    CART {
        int cart_id PK
        int customer_id FK
    }

    CART_ITEM {
        int cart_item_id PK
        int cart_id FK
        int product_id FK
        int quantity
    }

    PRODUCT {
        int product_id PK
        string product_name
        string sku
        decimal cost_price
        decimal selling_price
    }

    ORDERS {
        int order_id PK
        int customer_id FK
        string order_number
        string status
        string payment_status
        decimal total_amount
    }

    ORDER_ITEM {
        int order_item_id PK
        int order_id FK
        int product_id FK
        int quantity
    }

    PAYMENT {
        int payment_id PK
        int order_id FK
        string razorpay_order_id
        string razorpay_payment_id
        string status
    }
```

*Note: This is a simplified diagram of the customer and payment domain, not the complete database schema.*

---

## 📁 Project Structure

```text
NexStock/
│
├── nextStock-backend/
│   └── Inventory/
│       ├── src/
│       │   └── main/
│       │       ├── java/
│       │       └── resources/
│       └── pom.xml
│
├── nextStock-frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   └── utils/
│   └── package.json
│
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

Make sure the following are installed:

- Java JDK compatible with the backend configuration
- Node.js and npm
- MySQL Server
- Git
- Razorpay test account (for payment testing)

### 1. Clone the Repository

```bash
git clone https://github.com/mahak0505/NextStock.git
cd NextStock
```

### 2. Configure MySQL

Create the database:

```sql
CREATE DATABASE inventory_management;
```

Configure the database connection in the backend's `application.properties` file.

Example:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/inventory_management
spring.datasource.username=YOUR_DB_USERNAME
spring.datasource.password=YOUR_DB_PASSWORD
```

Use your actual local database credentials. Do not commit passwords to GitHub.

### 3. Configure Environment Variables

For Razorpay test payments, configure:

```powershell
$env:RAZORPAY_KEY_ID="your_test_key_id"
$env:RAZORPAY_KEY_SECRET="your_test_key_secret"
```

Keep all secret credentials outside the source code and repository.

### 4. Run the Backend

Open a terminal:

```powershell
cd nextStock-backend/Inventory
.\mvnw.cmd spring-boot:run
```

Backend URL:

`http://localhost:8080`

### 5. Run the Frontend

Open another terminal from the project root:

```powershell
cd nextStock-frontend
npm install
npm run dev
```

Frontend URL:

`http://localhost:5173`

---

## 💳 Payment Testing

NexStock integrates Razorpay for online checkout.

- Use Razorpay test credentials during development.
- Use the Razorpay test checkout methods to simulate payments.
- The backend verifies the payment signature before confirming an order.
- Never use or publish real payment credentials in the repository.

---
## 📌 Project Status

Core retail management and e-commerce functionality has been implemented, including:

- Retail and inventory management
- Demand forecasting and restock recommendations
- Dashboard and business analytics
- JWT authentication and role-based access control
- Customer storefront and shopping cart
- Checkout and order management
- Razorpay payment gateway integration (test mode)
- AI-powered inventory assistant

Further UI enhancements, documentation, and production-readiness improvements are ongoing.

---

## 👩‍💻 Author

**Mahak Bansal**

B.Tech – Computer Engineering

IET DAVV, Indore

[GitHub Profile](https://github.com/mahak0505)

---

⭐ If you find this project interesting, feel free to explore the repository!