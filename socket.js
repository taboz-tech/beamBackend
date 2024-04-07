const socketio = require("socket.io");
const { authenticateSocketToken } = require("./authMiddleware");
const { Server } = require("socket.io");
const Notification = require("./models/notifications_model");
const User = require("./models/user_model");
const Message = require("./models/messages_model");


// Define data structure to store active connections
const activeConnections = new Map();

const socketAuthMiddleware = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;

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
  const userIdString = userId.toString();
  const socket = activeConnections.get(userIdString);
  if (socket) {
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
      const userId = socket.user ? socket.user._id.toString() : null;
      if (userId) {
        console.log(`User ${userId} connected via socket: ${socket.id}`);
        // Store active connection
        activeConnections.set(userId, socket);
        // Update last seen timestamp
        await updateLastSeen(userId);
        
        // Check for pending notifications and send them if any
        const pending = await getPendingNotifications(userId);
        if (pending.length > 0) {
          pending.forEach((notification) => {
            sendNotification(userId, notification);
          });
          clearPendingNotifications(userId);
        }

        socket.on("disconnect", () => {
          console.log(`User ${userId} disconnected`);
          activeConnections.delete(userId);
           // Update last seen timestamp when user disconnects
           updateLastSeen(userId)
            .then(() => {})
            .catch((error) => {
              console.error("Error updating last seen timestamp:", error);
            });
        });
        // Listen for message events
        socket.on("send_message", async (data) => {
          try {
            // Create message document and save to database
            const message = await Message.create({
              sender: userId,
              receiver: data.receiver,
              message: data.message,
              status: "pending",
            });

            // Check if the receiver is online
            const receiverSocket = activeConnections.get(
              data.receiver.toString()
            );

            // Get sender's details
            const senderDetails = await User.findById(userId);
            const senderName = `${senderDetails.firstname} ${senderDetails.lastname}`;

            if (receiverSocket) {
              // If online, emit a socket event to deliver the message in real-time
              receiverSocket.emit("receive_message", message);
              const notification = `New message received from ${senderName}`;
              sendNotification(data.receiver, notification);

              // Update timeReceived to current date/time and status
              message.timeReceived = new Date();
              message.status = "delivered";
              await message.save();
            } else {
              // If offline, store the message as a pending notification
              // Get sender's details
              const senderDetails = await User.findById(userId);
              const senderName = `${senderDetails.firstname} ${senderDetails.lastname}`;
              storePendingNotification(
                data.receiver,
                `New message received from ${senderName}`
              );
            }
          } catch (error) {
            console.error("Error sending message:", error);
          }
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

// Function to store pending notification in MongoDB
const storePendingNotification = async (userId, notification) => {
  try {
    await Notification.create({ userId, notification });
  } catch (error) {
    console.error("Error storing pending notification:", error);
  }
};

// Function to retrieve pending notifications for a user from MongoDB
const getPendingNotifications = async (userId) => {
  try {
    const notifications = await Notification.find({ userId });
    return notifications.map((notification) => notification.notification);
  } catch (error) {
    console.error("Error retrieving pending notifications:", error);
    return [];
  }
};

// Function to clear pending notifications for a user from MongoDB
const clearPendingNotifications = async (userId) => {
  try {
    await Notification.deleteMany({ userId });
  } catch (error) {
    console.error("Error clearing pending notifications:", error);
  }
};

// Define a function to update the last seen timestamp for a user
const updateLastSeen = async (userId) => {
  try {
    // Update the last seen timestamp in your database
    await User.findByIdAndUpdate(userId, { lastLogin: new Date() });
  } catch (error) {
    console.error("Error updating last seen timestamp:", error);
  }
};

module.exports = { initSocket, sendNotification };