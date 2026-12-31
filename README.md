# NexStock – Smart Inventory Management & Demand Forecasting

NexStock is a full-stack inventory management and demand forecasting application designed to help businesses manage products, monitor stock levels, track sales, handle procurement, and make data-driven inventory decisions.

It also provides a customer-facing storefront with shopping cart functionality and online payment integration.

## Features

### Inventory & Operations
- Product and category management
- Inventory and stock transaction tracking
- Supplier management
- Sales and sale-item management
- Purchase order management
- Low-stock alerts and restock recommendations
- Dashboard and sales analytics

### Demand Forecasting
- Moving Average forecasting
- Weighted Moving Average forecasting
- Historical sales-based demand estimation
- Inventory planning and reorder recommendations

### Customer Storefront
- Customer registration and login
- Browse and search products
- Product details and availability
- Shopping cart with quantity management
- Checkout and shipping details
- Order history and order details
- Customer profile management

### Payment Integration
- Razorpay payment gateway integration
- Payment order creation
- Server-side payment signature verification
- Payment and order status management
- Test-mode payment support

### Security & Access Control
Role-based access control (RBAC) with four roles:

| Role | Access |
|---|---|
| ADMIN | Full administrative access |
| INVENTORY_MANAGER | Inventory and business operations |
| SUPPLIER | Supplier-specific access |
| CUSTOMER | Storefront, cart, orders and profile |

JWT-based authentication and Spring Security protect the backend APIs.

### AI Inventory Assistant
- AI-powered inventory-related assistance
- Support for inventory and business queries

## Technology Stack

**Backend**
- Java
- Spring Boot
- Spring Data JPA / Hibernate
- Spring Security
- JWT Authentication
- REST APIs
- Maven

**Frontend**
- React.js
- JavaScript
- HTML5
- CSS3
- Vite
- Axios
- Recharts

**Database**
- MySQL

**Payment Gateway**
- Razorpay

**Forecasting**
- Moving Average
- Weighted Moving Average

## Architecture

NexStock follows a modular monolithic architecture. The frontend communicates with the Spring Boot backend through REST APIs, while the backend manages business logic, authentication, and database operations.

```mermaid
flowchart TD
    A[React Frontend] --> B[Spring Boot REST API]
    B --> C[Authentication & RBAC]
    B --> D[Inventory Management]
    B --> E[Sales & Procurement]
    B --> F[Demand Forecasting]
    B --> G[Customer Store & Orders]
    B --> H[Payment Integration]
    C --> I[(MySQL Database)]
    D --> I
    E --> I
    F --> I
    G --> I
    H --> J[Razorpay]
```

## Project Structure

```text
NexStock/
├── nextStock-backend/
│   └── Inventory/
│       ├── src/
│       └── pom.xml
│
├── nextStock-frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── styles/
│   └── package.json
│
└── README.md
```

## Getting Started

### Prerequisites

- Java JDK 26
- Node.js and npm
- MySQL Server
- Git
- Razorpay test account (for payment testing)

### 1. Clone the Repository

```bash
git clone https://github.com/mahak0505/NextStock.git
cd NextStock
```

### 2. Configure the Database

Create a MySQL database named:

```sql
CREATE DATABASE inventory_management;
```

Configure the database URL, username, and password in the backend's `application.properties` or environment configuration.

### 3. Start the Backend

```bash
cd nextStock-backend/Inventory
```

Configure the Razorpay test credentials as environment variables:

```powershell
$env:RAZORPAY_KEY_ID="your_test_key_id"
$env:RAZORPAY_KEY_SECRET="your_test_key_secret"
```

Start Spring Boot:

```bash
.\mvnw.cmd spring-boot:run
```

Backend runs at:

`http://localhost:8080`

### 4. Start the Frontend

Open another terminal:

```bash
cd nextStock-frontend
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## Payment Testing

Razorpay is integrated in test mode. Use Razorpay test credentials and test payment methods for checkout demonstrations.

Never commit real payment credentials or secret keys to the repository.

## Project Status

Core inventory management, demand forecasting, role-based access control, customer storefront, cart, checkout, and Razorpay test payment integration have been implemented.

Further improvements, UI enhancements, and production-hardening work are ongoing.

## Author

**Mahak Bansal**

B.Tech – Computer Engineering

IET DAVV, Indore

GitHub: https://github.com/mahak0505