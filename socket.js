const socketio = require("socket.io");
const { authenticateSocketToken } = require("./authMiddleware");
const { Server } = require("socket.io");

// Define data structure to store active connections and pending notifications
const activeConnections = new Map(); // Map userId => socket
const pendingNotifications = new Map(); // Map userId => Array of notifications

const socketAuthMiddleware = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    console.log("Received token:", token);

    await authenticateSocketToken(token, socket, (error) => {
      if (error) {
        console.error("Authentication error:", error);
        return next(new Error("Unauthorized"));
      }

      // Authentication succeeded
      console.log("Authentication successful");
      next();
    });
  } catch (error) {
    console.error("Error during token authentication:", error);
    return next(new Error("Invalid token"));
  }
};

// Function to send notification to a specific user
const sendNotification = (userId, notification) => {
  console.log(activeConnections);
  console.log(`the user i want to log is ${userId}`);
  const userIdString = userId.toString();
  console.log(`userIdString: ${userIdString}`); // Add this line
  const socket = activeConnections.get(userIdString);
  console.log(`the socket after retrieving is ${socket}`);
  if (socket) {
    console.log(`It's available for ${userId}`);
    // User is online, send notification directly
    socket.emit("notification", notification);
  } else {
    // User is offline, store notification for later
    storePendingNotification(userId, notification);
  }
};


const initSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: "*",
    },
  });

  io.use(socketAuthMiddleware);

  io.on("connection", async (socket) => {
    try {
      const userId = socket.user ? socket.user._id : null;
      if (userId) {
        console.log(`User ${userId} connected via socket: ${socket.id}`);
        // Store active connection
        activeConnections.set(userId.toString(), socket);
        // Check for pending notifications and send them if any
        const pending = getPendingNotifications(userId);
        if (pending.length > 0) {
          pending.forEach((notification) => {
            socket.emit("notification", notification);
          });
          clearPendingNotifications(userId); // Clear pending notifications after sending
        }

        socket.on("disconnect", () => {
          console.log(`User ${userId} disconnected`);
          activeConnections.delete(userId);
        });

      } else {
        console.log(`Anonymous user connected via socket: ${socket.id}`);
      }
    } catch (error) {
      console.error("Error logging user ID on socket connection:", error);
    }
  });

  // Function to handle disconnection and remove from active connections
  io.on("disconnect", () => {
    const userId = getUserIdFromSocket(socket);
    if (userId) {
      console.log(`User ${userId} disconnected`);
      activeConnections.delete(userId);
    }
  });

  return io;
};

// Sample functions for storing and retrieving pending notifications
const storePendingNotification = (userId, notification) => {
  if (!pendingNotifications.has(userId)) {
    pendingNotifications.set(userId, []);
  }
  pendingNotifications.get(userId).push(notification);
};

const getPendingNotifications = (userId) => {
  return pendingNotifications.get(userId) || [];
};

const clearPendingNotifications = (userId) => {
  pendingNotifications.delete(userId);
};

module.exports = { initSocket, sendNotification };
