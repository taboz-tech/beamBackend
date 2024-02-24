


# HotCourier Management System

HotCourier Management System is a Node.js application built with Express.js and MongoDB for managing courier services. It provides APIs for user authentication, user management, package management, activity logging, package assignments, and analytics.

---

## Features

- **User Authentication:** Secure user authentication using JWT tokens.
- **Role-based Access Control:** Admin and User roles with different access permissions.
- **User Management:** CRUD operations for managing users.
- **Package Management:** Create, update, and delete courier packages.
- **Activity Logging:** Log user activities for auditing and monitoring purposes.
- **Package Assignments:** Assign packages to users for delivery.
- **Analytics:** Analyze courier service data to gain insights.

---

## Installation

1. **Clone the repository:**

    ```
    git clone https://github.com/taboz-tech/hotCourier-Backend.git
    ```

2. **Install dependencies:**

    ```
    cd hotCourier-Backend
    npm install
    ```

3. **Set up environment variables:**

    Create a `.env` file in the root directory and add the following variables:

    ```
    DB_URL=mongodb://127.0.0.1:27017/hotCourier_db?ssl=false
    SECRET_KEY=D1273193E7D71E9CD95E61A13321B
    REFRESH_TOKEN_SECRET=CEF7E2118ED93947C12326E5E3D58
    ```

4. **Start the server:**

    ```
    npm start
    ```

    The server will start running on http://localhost:3061 by default.

---

## Usage

### User Authentication

- **Register a new user:** `POST /hotCourier/register`
- **Login:** `POST /hotCourier/login`

### User Management

- **Get all users (Admin only):** `GET /hotCourier/users`
- **Get user by ID:** `GET /hotCourier/users/:userId`
- **Update user:** `PUT /hotCourier/users/:userId`
- **Delete user:** `DELETE /hotCourier/users/:userId`

### Package Management

- **Create a new package:** `POST /hotCourier/packages`
- **Get all packages:** `GET /hotCourier/packages`
- **Get package by ID:** `GET /hotCourier/packages/:packageId`
- **Update package:** `PUT /hotCourier/packages/:packageId`
- **Delete package:** `DELETE /hotCourier/packages/:packageId`

### Activity Logging

- **Get all activity logs (Admin only):** `GET /hotCourier/logs`
- **Get activity log by ID:** `GET /hotCourier/logs/:logId`

### Package Assignments

- **Assign package to user:** `POST /hotCourier/assignment`
- **Get all package assignments:** `GET /hotCourier/assignment`
- **Get package assignment by ID:** `GET /hotCourier/assignment/:assignmentId`
- **Update package assignment:** `PUT /hotCourier/assignment/:assignmentId`
- **Delete package assignment:** `DELETE /hotCourier/assignment/:assignmentId`

### Analytics

- **Get analytics data:** `GET /hotCourier/analytics`

---

## Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

---

## License

This project is licensed under a Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International License. For more details, see the [LICENSE](LICENSE) file.

---

## Credits

- **Author:** Tavonga Mafura
- **Email:** mafuratavonga@gmail.com