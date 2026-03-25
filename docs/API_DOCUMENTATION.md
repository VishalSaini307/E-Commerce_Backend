# API Documentation

## Base URL

`http://localhost:3000`

## Health Check

`GET /health`

## Authentication

Protected routes require:

`Authorization: Bearer <access_token>`

## Environment Variables

Use `.env.example` as the template.

- `PORT`
- `NODE_ENV`
- `MONGODB_URI`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `ACCESS_TOKEN_EXPIRES_IN`
- `REFRESH_TOKEN_EXPIRES_IN`
- `RESET_TOKEN_EXPIRES_IN_MINUTES`
- `API_RATE_LIMIT_WINDOW_MINUTES`
- `API_RATE_LIMIT_MAX`
- `AUTH_RATE_LIMIT_WINDOW_MINUTES`
- `AUTH_RATE_LIMIT_MAX`
- `CORS_ORIGIN`
- `CLIENT_URL`
- `ADMIN_REGISTRATION_SECRET`
- `MAX_PAGE_SIZE`

## Auth Endpoints

### Register

`POST /api/auth/register`

```json
{
  "name": "Admin User",
  "email": "admin@example.com",
  "password": "SecurePass123",
  "role": "admin",
  "adminSecret": "change-this-admin-secret",
  "address": {
    "line1": "221B Baker Street",
    "city": "London",
    "postalCode": "NW16XE",
    "country": "UK"
  }
}
```

### Login

`POST /api/auth/login`

```json
{
  "email": "admin@example.com",
  "password": "SecurePass123"
}
```

### Refresh Token

`POST /api/auth/refresh-token`

```json
{
  "refreshToken": "your-refresh-token"
}
```

### Forgot Password

`POST /api/auth/forgot-password`

```json
{
  "email": "admin@example.com"
}
```

Returns a simulated email payload containing the reset token and reset URL.

### Reset Password

`POST /api/auth/reset-password`

```json
{
  "token": "reset-token-from-forgot-password",
  "newPassword": "NewSecurePass123"
}
```

### Current User

`GET /api/auth/me`

### Logout

`POST /api/auth/logout`

## Product Endpoints

### Create Product

Admin only.

`POST /api/products`

```json
{
  "name": "Gaming Laptop",
  "description": "High performance laptop with RTX graphics.",
  "price": 1499.99,
  "category": "electronics",
  "stock": 12,
  "images": [
    "https://example.com/laptop-1.jpg"
  ]
}
```

### Get All Products

`GET /api/products?page=1&limit=10&category=electronics&minPrice=100&maxPrice=2000&sort=-price&search=laptop`

Supported query parameters:

- `page`
- `limit`
- `category`
- `minPrice`
- `maxPrice`
- `sort`
- `search`

Supported sort fields:

- `price`
- `-price`
- `createdAt`
- `-createdAt`
- `name`
- `-name`

### Get Single Product

`GET /api/products/:id`

### Update Product

Admin only.

`PUT /api/products/:id`

### Delete Product

Admin only.

`DELETE /api/products/:id`

### Add or Update Review

Authenticated users only.

`POST /api/products/:id/reviews`

```json
{
  "rating": 5,
  "comment": "Excellent product and fast delivery."
}
```

## Order Endpoints

### Create Order

Authenticated users only.

`POST /api/orders`

```json
{
  "items": [
    {
      "productId": "PUT_PRODUCT_ID_HERE",
      "quantity": 2
    }
  ],
  "shippingAddress": {
    "line1": "123 Main Street",
    "city": "New York",
    "postalCode": "10001",
    "country": "USA"
  },
  "paymentMethod": "cod"
}
```

### Get My Orders

`GET /api/orders/my-orders`

### Get Single Order

Owner or admin only.

`GET /api/orders/:id`

### Get All Orders

Admin only.

`GET /api/orders?page=1&limit=10&status=pending`

### Update Order Status

Admin only.

`PATCH /api/orders/:id/status`

```json
{
  "status": "shipped"
}
```

## Security Features Included

- Password hashing with `bcrypt`
- JWT access token authentication
- Refresh token rotation with hashed storage
- Rate limiting with `express-rate-limit`
- Helmet security headers
- CORS configuration
- Zod-based validation and input shaping
- Centralized error handling

## Response Notes

- Validation failures return HTTP `400`
- Authentication failures return HTTP `401`
- Authorization failures return HTTP `403`
- Duplicate records return HTTP `409`
- Missing resources return HTTP `404`
