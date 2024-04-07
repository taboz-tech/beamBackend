const express = require("express");
const router = express.Router();
const Message = require("../models/messages_model");

router.get("/last-messages", async (req, res) => {
  try {
    const userId = req.user._id;

    // Update all messages where the user is the receiver to "delivered" status
    await Message.updateMany(
      { receiver: userId, status: "pending" },
      { $set: { status: "delivered", timeReceived: new Date() } }
    );
    // Find unique IDs to fetch last messages for
    const messages = await Message.find({
      $or: [{ sender: userId }, { receiver: userId }],
    });

    const uniqueIdsMap = new Map();
    messages.forEach((message) => {
      if (
        message.sender.toString() !== userId &&
        !uniqueIdsMap.has(message.sender.toString())
      ) {
        uniqueIdsMap.set(message.sender.toString(), true);
      }
      if (
        message.receiver.toString() !== userId &&
        !uniqueIdsMap.has(message.receiver.toString())
      ) {
        uniqueIdsMap.set(message.receiver.toString(), true);
      }
    });
    const uniqueIds = Array.from(uniqueIdsMap.keys());

    // Fetch last message for each unique ID
    const lastMessages = await Promise.all(
      uniqueIds.map(async (uniqueId) => {
        // Fetch the last message for the current uniqueId
        const lastMessage = await Message.findOne({
          $or: [
            { sender: userId, receiver: uniqueId },
            { sender: uniqueId, receiver: userId },
          ],
        })
          .sort({ createdAt: -1 })
          .populate({
            path: "sender",
            select: "firstname lastname lastLogin",
          })
          .populate({
            path: "receiver",
            select: "firstname lastname lastLogin",
          });

        // Fetch the count of unread messages for the current uniqueId
        const unreadCount = await Message.countDocuments({
          sender: uniqueId,
          receiver: userId,
          status: { $ne: "read" }, // "read" status indicates read messages
        });

        // Combine the last message and unread count into one object
        return {
          lastMessage,
          unreadCount,
        };
      })
    );

    res.json(lastMessages);
  } catch (error) {
    console.error("Error fetching all messages:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/chats/:receiverId", async (req, res) => {
  try {
    const receiverId = req.params.receiverId;
    const senderId = req.user._id;

    // Update messages where senderId is the receiver to mark them as read
    await Message.updateMany(
      { sender: receiverId, receiver: senderId },
      { $set: { status: "read", timeRead: new Date() } }
    );

    const messages = await Message.find({
      $or: [
        { sender: senderId, receiver: receiverId },
        { sender: receiverId, receiver: senderId },
      ],
    })
      .populate({
        path: "sender",
        select: "firstname lastname lastLogin",
      })
      .populate({
        path: "receiver",
        select: "firstname lastname lastLogin",
      });

    res.json(messages);
  } catch (error) {
    console.error("Error fetching messages:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE endpoint to delete a message
router.delete("/:messageId", async (req, res) => {
  try {
    const messageId = req.params.messageId;
    const userId = req.user._id;

    // Check if the message exists and belongs to the user
    const message = await Message.findOne({ _id: messageId });
    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }
    if (
      message.sender.toString() !== userId &&
      message.receiver.toString() !== userId
    ) {
      return res
        .status(403)
        .json({ error: "Unauthorized to delete this message" });
    }

    // Delete the message
    await Message.findByIdAndDelete(messageId);

    res.json({ message: "Message deleted successfully" });
  } catch (error) {
    console.error("Error deleting message:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE endpoint to delete all messages where the user or requester is either sender or receiver
router.delete("/delete-messages/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const requesterId = req.user._id;

    // Delete messages where either the user or the requester is sender and the other is receiver
    await Message.deleteMany({
      $or: [
        { sender: userId, receiver: requesterId },
        { sender: requesterId, receiver: userId },
      ],
    });

    res.json({ message: "Messages deleted successfully" });
  } catch (error) {
    console.error("Error deleting messages:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Route to mark a message as read
router.put("/:messageId", async (req, res) => {
  try {
    const { messageId } = req.params;

    // Find the message by ID and update its status to "read"
    const message = await Message.findOneAndUpdate(
      { _id: messageId },
      { $set: { status: "read", timeRead: new Date() } },
      { new: true } // Return the updated message after the update
    );

    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    res.json({ message: "Message marked as read", updatedMessage: message });
  } catch (error) {
    console.error("Error marking message as read:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;
