const chatbotService = require('../services/chatbotService');

const sendChatMessage = async (req, res, next) => {
  try {
    const { message } = req.body;
    const result = await chatbotService.processMessage(req.user._id, message);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  sendChatMessage,
};
