


# Beam Management System

Beam Management System is a Node.js application built with Express.js and MongoDB for managing courier services. It provides APIs for user authentication, user management, package management, activity logging, package assignments, and analytics.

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
    git clone https://github.com/taboz-tech/beamBackend.git
    ```

2. **Install dependencies:**

    ```
    cd beamBackend
    npm install
    ```

3. **Set up environment variables:**

    Create a `.env` file in the root directory and add the following variables:

    ```
    DB_URL=mongodb://127.0.0.1:27017/beam_db?ssl=false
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

- **Register a new user:** `POST /beam/register`
- **Login:** `POST /beam/login`

### User Management

- **Get all users (Admin only):** `GET /beam/users`
- **Get user by ID:** `GET /beam/users/:userId`
- **Update user:** `PUT /beam/users/:userId`
- **Delete user:** `DELETE /beam/users/:userId`

### Package Management

- **Create a new package:** `POST /beam/packages`
- **Get all packages:** `GET /beam/packages`
- **Get package by ID:** `GET /beam/packages/:packageId`
- **Update package:** `PUT /beam/packages/:packageId`
- **Delete package:** `DELETE /beam/packages/:packageId`

### Activity Logging

- **Get all activity logs (Admin only):** `GET /beam/logs`
- **Get activity log by ID:** `GET /beam/logs/:logId`

### Package Assignments

- **Assign package to user:** `POST /beam/assignment`
- **Get all package assignments:** `GET /beam/assignment`
- **Get package assignment by ID:** `GET /beam/assignment/:assignmentId`
- **Update package assignment:** `PUT /beam/assignment/:assignmentId`
- **Delete package assignment:** `DELETE /beam/assignment/:assignmentId`

### Analytics

- **Get analytics data:** `GET /beam/analytics`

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