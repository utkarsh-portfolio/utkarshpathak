import TelegramBot from 'node-telegram-bot-api';
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import UserSession from '../models/UserSession.js';
import Ticket from '../models/Ticket.js';
import geminiService from './geminiService.js';
import airtableService from './airtableService.js';

class TelegramBotService {
  constructor() {
    this.bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: true });
    this.uploadsDir = path.join(process.cwd(), 'uploads');

    // Create uploads directory if it doesn't exist
    if (!fs.existsSync(this.uploadsDir)) {
      fs.mkdirSync(this.uploadsDir, { recursive: true });
    }

    this.setupHandlers();
  }

  setupHandlers() {
    // Command handlers
    this.bot.onText(/\/start/, this.handleStart.bind(this));
    this.bot.onText(/\/newticket/, this.handleNewTicket.bind(this));
    this.bot.onText(/\/mytickets/, this.handleMyTickets.bind(this));
    this.bot.onText(/\/help/, this.handleHelp.bind(this));
    this.bot.onText(/\/cancel/, this.handleCancel.bind(this));

    // Photo handler
    this.bot.on('photo', this.handlePhoto.bind(this));

    // Text message handler
    this.bot.on('message', this.handleMessage.bind(this));

    // Callback query handler (for inline keyboard buttons)
    this.bot.on('callback_query', this.handleCallbackQuery.bind(this));

    console.log('Telegram bot is running...');
  }

  async handleStart(msg) {
    const chatId = msg.chat.id;
    const firstName = msg.from.first_name || 'there';

    await this.getOrCreateSession(chatId);

    const welcomeMessage = `👋 Welcome ${firstName}!

I'm your Property Maintenance Assistant. I help you report and track maintenance issues.

🔹 Send me a photo of any property issue
🔹 I'll analyze it using AI and create a ticket
🔹 You can review and edit the ticket details
🔹 Track your tickets anytime

Commands:
/newticket - Report a new issue
/mytickets - View your tickets
/help - Get help
/cancel - Cancel current operation`;

    await this.bot.sendMessage(chatId, welcomeMessage);
  }

  async handleNewTicket(msg) {
    const chatId = msg.chat.id;
    const session = await this.getOrCreateSession(chatId);

    session.state = 'awaiting_image';
    session.currentTicket = null;
    await session.save();

    await this.bot.sendMessage(
      chatId,
      '📸 Please send me a photo of the maintenance issue you\'d like to report.'
    );
  }

  async handleMyTickets(msg) {
    const chatId = msg.chat.id;

    try {
      const tickets = await Ticket.find({ tenantChatId: chatId.toString() })
        .sort({ createdAt: -1 })
        .limit(10);

      if (tickets.length === 0) {
        await this.bot.sendMessage(chatId, '📋 You have no tickets yet. Use /newticket to create one.');
        return;
      }

      let message = '📋 *Your Recent Tickets:*\n\n';

      tickets.forEach((ticket, index) => {
        const statusEmoji = {
          'open': '🔴',
          'in-progress': '🟡',
          'completed': '🟢'
        }[ticket.status] || '⚪';

        message += `${index + 1}. ${statusEmoji} *${ticket.title}*\n`;
        message += `   Property: ${ticket.propertyID}\n`;
        message += `   Priority: ${ticket.priority.toUpperCase()}\n`;
        message += `   Status: ${ticket.status}\n`;
        message += `   Created: ${ticket.createdAt.toLocaleDateString()}\n\n`;
      });

      await this.bot.sendMessage(chatId, message, { parse_mode: 'Markdown' });
    } catch (error) {
      console.error('Error fetching tickets:', error);
      await this.bot.sendMessage(chatId, '❌ Error fetching your tickets. Please try again.');
    }
  }

  async handleHelp(msg) {
    const chatId = msg.chat.id;

    const helpMessage = `🤖 *Property Maintenance Bot Help*

*How to report an issue:*
1. Send /newticket or just send a photo
2. I'll analyze it and create a ticket
3. Review the ticket details
4. Edit any field if needed
5. Submit the ticket

*Commands:*
/newticket - Report a new maintenance issue
/mytickets - View your recent tickets
/help - Show this help message
/cancel - Cancel current operation

*Editing Tickets:*
When reviewing a ticket, use the buttons to edit:
• Title - Brief issue description
• Description - Detailed explanation
• Category - Type of maintenance issue
• Priority - Urgency level (high/medium/low)
• Property ID - Your property identifier

*Questions?*
Just send me a message anytime!`;

    await this.bot.sendMessage(chatId, helpMessage, { parse_mode: 'Markdown' });
  }

  async handleCancel(msg) {
    const chatId = msg.chat.id;
    const session = await this.getOrCreateSession(chatId);

    session.state = 'idle';
    session.currentTicket = null;
    session.editingField = null;
    await session.save();

    await this.bot.sendMessage(chatId, '❌ Operation cancelled. Use /newticket to start over.');
  }

  async handlePhoto(msg) {
    const chatId = msg.chat.id;

    // Ignore if message also has a command
    if (msg.text && msg.text.startsWith('/')) {
      return;
    }

    const session = await this.getOrCreateSession(chatId);

    // If not expecting an image, prompt for property ID first
    if (session.state === 'idle' || session.state !== 'awaiting_image') {
      session.state = 'awaiting_property_id';
      session.currentTicket = { photo: msg.photo };
      await session.save();

      await this.bot.sendMessage(
        chatId,
        '🏠 Great! What is your Property ID?\n\n(This helps us identify your property)'
      );
      return;
    }

    await this.bot.sendMessage(chatId, '⏳ Analyzing your image... Please wait.');

    try {
      // Download the photo
      const photo = msg.photo[msg.photo.length - 1]; // Get highest resolution
      const fileId = photo.file_id;
      const file = await this.bot.getFile(fileId);
      const filePath = file.file_path;

      // Download and save the image
      const imageUrl = `https://api.telegram.org/file/bot${process.env.TELEGRAM_BOT_TOKEN}/${filePath}`;
      const localPath = path.join(this.uploadsDir, `${Date.now()}_${fileId}.jpg`);

      const response = await axios({
        method: 'GET',
        url: imageUrl,
        responseType: 'stream'
      });

      const writer = fs.createWriteStream(localPath);
      response.data.pipe(writer);

      await new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
      });

      // Analyze with Gemini
      const analysis = await geminiService.analyzePropertyImage(localPath);

      // Store in session
      session.currentTicket = {
        ...analysis,
        imageUrl,
        localPath
      };
      session.state = 'awaiting_property_id';
      await session.save();

      await this.bot.sendMessage(
        chatId,
        `✅ Image analyzed successfully!\n\n🏠 What is your Property ID?\n\n(This helps us identify your property)`
      );
    } catch (error) {
      console.error('Error processing photo:', error);
      await this.bot.sendMessage(
        chatId,
        '❌ Error processing your image. Please try again or use /cancel to start over.'
      );
    }
  }

  async handleMessage(msg) {
    const chatId = msg.chat.id;

    // Ignore commands and photos
    if (msg.text && msg.text.startsWith('/')) {
      return;
    }

    if (msg.photo) {
      return;
    }

    if (!msg.text) {
      return;
    }

    const session = await this.getOrCreateSession(chatId);

    // Handle based on current state
    switch (session.state) {
      case 'awaiting_property_id':
        await this.handlePropertyIdInput(chatId, msg.text, session);
        break;

      case 'editing_field':
        await this.handleFieldEdit(chatId, msg.text, session);
        break;

      case 'idle':
        await this.handleIdleMessage(chatId, msg.text);
        break;

      default:
        await this.bot.sendMessage(
          chatId,
          'I\'m not sure what you need. Use /help to see available commands.'
        );
    }
  }

  async handlePropertyIdInput(chatId, propertyId, session) {
    if (!session.tenantName) {
      // First, get tenant name
      session.tenantName = propertyId;
      session.state = 'awaiting_property_id';
      await session.save();

      await this.bot.sendMessage(
        chatId,
        `👤 Thanks! Now, what is your Property ID?`
      );
      return;
    }

    session.propertyID = propertyId;
    session.state = 'reviewing_ticket';
    await session.save();

    await this.showTicketReview(chatId, session);
  }

  async showTicketReview(chatId, session) {
    const ticket = session.currentTicket;

    const priorityEmoji = {
      'high': '🔴',
      'medium': '🟡',
      'low': '🟢'
    }[ticket.priority] || '⚪';

    const message = `📋 *Ticket Preview*

🏠 *Property ID:* ${session.propertyID}
👤 *Raised By:* ${session.tenantName}

📌 *Title:* ${ticket.title}

📝 *Description:*
${ticket.description}

🏷️ *Category:* ${ticket.category}
${priorityEmoji} *Priority:* ${ticket.priority.toUpperCase()}

Please review the details. You can edit any field or submit the ticket.`;

    const keyboard = {
      inline_keyboard: [
        [
          { text: '✏️ Edit Title', callback_data: 'edit_title' },
          { text: '✏️ Edit Description', callback_data: 'edit_description' }
        ],
        [
          { text: '✏️ Edit Category', callback_data: 'edit_category' },
          { text: '✏️ Edit Priority', callback_data: 'edit_priority' }
        ],
        [
          { text: '✏️ Edit Property ID', callback_data: 'edit_property_id' },
          { text: '✏️ Edit Name', callback_data: 'edit_name' }
        ],
        [
          { text: '✅ Submit Ticket', callback_data: 'submit_ticket' },
          { text: '❌ Cancel', callback_data: 'cancel_ticket' }
        ]
      ]
    };

    await this.bot.sendMessage(chatId, message, {
      parse_mode: 'Markdown',
      reply_markup: keyboard
    });
  }

  async handleCallbackQuery(query) {
    const chatId = query.message.chat.id;
    const data = query.data;

    await this.bot.answerCallbackQuery(query.id);

    const session = await this.getOrCreateSession(chatId);

    if (data.startsWith('edit_')) {
      const field = data.replace('edit_', '');
      await this.initiateFieldEdit(chatId, field, session);
    } else if (data.startsWith('set_category_')) {
      const category = data.replace('set_category_', '');
      session.currentTicket.category = category;
      session.state = 'reviewing_ticket';
      session.editingField = null;
      await session.save();
      await this.bot.sendMessage(chatId, `✅ Category set to: ${category}`);
      await this.showTicketReview(chatId, session);
    } else if (data.startsWith('set_priority_')) {
      const priority = data.replace('set_priority_', '');
      session.currentTicket.priority = priority;
      session.state = 'reviewing_ticket';
      session.editingField = null;
      await session.save();
      await this.bot.sendMessage(chatId, `✅ Priority set to: ${priority.toUpperCase()}`);
      await this.showTicketReview(chatId, session);
    } else if (data === 'submit_ticket') {
      await this.submitTicket(chatId, session);
    } else if (data === 'cancel_ticket') {
      await this.handleCancel({ chat: { id: chatId } });
    }
  }

  async initiateFieldEdit(chatId, field, session) {
    session.state = 'editing_field';
    session.editingField = field;
    await session.save();

    const fieldNames = {
      'title': 'Title',
      'description': 'Description',
      'category': 'Category',
      'priority': 'Priority',
      'property_id': 'Property ID',
      'name': 'Your Name'
    };

    if (field === 'category') {
      const keyboard = {
        inline_keyboard: [
          [
            { text: '🔧 Plumbing', callback_data: 'set_category_Plumbing' },
            { text: '⚡ Electrical', callback_data: 'set_category_Electrical' }
          ],
          [
            { text: '❄️ HVAC', callback_data: 'set_category_HVAC' },
            { text: '🏗️ Structural', callback_data: 'set_category_Structural' }
          ],
          [
            { text: '🔌 Appliance', callback_data: 'set_category_Appliance' },
            { text: '🐛 Pest Control', callback_data: 'set_category_Pest Control' }
          ],
          [
            { text: '🧹 Cleaning', callback_data: 'set_category_Cleaning' },
            { text: '🔒 Security', callback_data: 'set_category_Security' }
          ],
          [{ text: '📦 Other', callback_data: 'set_category_Other' }]
        ]
      };

      await this.bot.sendMessage(chatId, 'Select a category:', { reply_markup: keyboard });
    } else if (field === 'priority') {
      const keyboard = {
        inline_keyboard: [
          [
            { text: '🔴 High', callback_data: 'set_priority_high' },
            { text: '🟡 Medium', callback_data: 'set_priority_medium' },
            { text: '🟢 Low', callback_data: 'set_priority_low' }
          ]
        ]
      };

      await this.bot.sendMessage(chatId, 'Select priority level:', { reply_markup: keyboard });
    } else {
      await this.bot.sendMessage(
        chatId,
        `Please enter the new ${fieldNames[field]}:`
      );
    }
  }

  async handleFieldEdit(chatId, value, session) {
    const field = session.editingField;

    if (field === 'property_id') {
      session.propertyID = value;
    } else if (field === 'name') {
      session.tenantName = value;
    } else {
      session.currentTicket[field] = value;
    }

    session.state = 'reviewing_ticket';
    session.editingField = null;
    await session.save();

    await this.bot.sendMessage(chatId, '✅ Updated!');
    await this.showTicketReview(chatId, session);
  }

  async submitTicket(chatId, session) {
    try {
      await this.bot.sendMessage(chatId, '⏳ Creating your ticket...');

      const ticketData = {
        propertyID: session.propertyID,
        raisedBy: session.tenantName,
        tenantChatId: chatId.toString(),
        title: session.currentTicket.title,
        description: session.currentTicket.description,
        category: session.currentTicket.category,
        priority: session.currentTicket.priority,
        status: 'open',
        imageUrl: session.currentTicket.imageUrl
      };

      // Save to MongoDB
      const ticket = await Ticket.create(ticketData);

      // Sync to Airtable
      try {
        const airtableRecordId = await airtableService.createTicket(ticket);
        ticket.airtableRecordId = airtableRecordId;
        await ticket.save();
      } catch (airtableError) {
        console.error('Error syncing to Airtable:', airtableError);
        // Continue even if Airtable fails
      }

      // Reset session
      session.state = 'idle';
      session.currentTicket = null;
      session.editingField = null;
      await session.save();

      const successMessage = `✅ *Ticket Created Successfully!*

🎫 Ticket ID: ${ticket._id}
🏠 Property: ${ticket.propertyID}
📌 ${ticket.title}
${ticket.priority === 'high' ? '🔴' : ticket.priority === 'medium' ? '🟡' : '🟢'} Priority: ${ticket.priority.toUpperCase()}

Your maintenance team has been notified and will address this issue soon.

Use /mytickets to view all your tickets.`;

      await this.bot.sendMessage(chatId, successMessage, { parse_mode: 'Markdown' });
    } catch (error) {
      console.error('Error submitting ticket:', error);
      await this.bot.sendMessage(
        chatId,
        '❌ Error creating ticket. Please try again or contact support.'
      );
    }
  }

  async handleIdleMessage(chatId, text) {
    await this.bot.sendMessage(
      chatId,
      `I received your message: "${text}"\n\nUse /newticket to report a maintenance issue or /help for more options.`
    );
  }

  async getOrCreateSession(chatId) {
    let session = await UserSession.findOne({ chatId: chatId.toString() });

    if (!session) {
      session = await UserSession.create({
        chatId: chatId.toString(),
        state: 'idle'
      });
    }

    return session;
  }
}

export default TelegramBotService;
