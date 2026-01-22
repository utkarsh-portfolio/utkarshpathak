# Telegram Property Maintenance Bot

An intelligent Telegram chatbot powered by Google's Gemini AI for managing property maintenance requests. Tenants can submit photos of issues, and the AI automatically analyzes them to generate detailed maintenance tickets that sync with Airtable for property management teams.

## Features

- 📸 **AI-Powered Image Analysis** - Uses Gemini 1.5 Flash to analyze property maintenance issues from photos
- 🎫 **Automated Ticket Generation** - Automatically creates tickets with title, description, category, and priority
- ✏️ **Interactive Editing** - Tenants can modify all ticket fields through conversational chat
- 🗄️ **MongoDB Storage** - All tickets stored in MongoDB for reliability and scalability
- 📊 **Airtable Integration** - Real-time sync to Airtable for maintenance team dashboard
- 💬 **Conversational UI** - Intuitive Telegram interface with inline keyboards
- 🔄 **Session Management** - Maintains conversation context for seamless user experience

## Architecture

```
┌─────────────┐
│   Tenant    │
│  (Telegram) │
└──────┬──────┘
       │ Photo + Chat
       ▼
┌─────────────────────┐
│  Telegram Bot API   │
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐       ┌──────────────┐
│   Bot Service       │──────▶│  Gemini AI   │
│  (Node.js)          │       │  (Analysis)  │
└──────┬──────────────┘       └──────────────┘
       │
       ├──────────────┐
       ▼              ▼
┌──────────┐   ┌─────────────┐
│ MongoDB  │   │  Airtable   │
│ (Storage)│   │ (Dashboard) │
└──────────┘   └─────────────┘
       │              │
       └──────┬───────┘
              ▼
      ┌──────────────────┐
      │ Maintenance Team │
      └──────────────────┘
```

## Tech Stack

- **Runtime**: Node.js (ES Modules)
- **Bot Framework**: node-telegram-bot-api
- **AI**: Google Gemini AI (gemini-1.5-flash)
- **Database**: MongoDB with Mongoose ODM
- **Dashboard**: Airtable API
- **Environment**: dotenv for configuration

## Installation

### Prerequisites

- Node.js 18+ and npm
- MongoDB instance (local or cloud like MongoDB Atlas)
- Telegram Bot Token (from [@BotFather](https://t.me/botfather))
- Google Gemini API Key (from [Google AI Studio](https://makersuite.google.com/app/apikey))
- Airtable Account with API Key and Base ID

### Step 1: Clone and Install

```bash
git clone <repository-url>
cd utkarshpathak
npm install
```

### Step 2: Configure Environment Variables

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# Telegram Bot Configuration
TELEGRAM_BOT_TOKEN=1234567890:ABCdefGHIjklMNOpqrsTUVwxyz

# Google Gemini AI Configuration
GEMINI_API_KEY=AIzaSyABC123def456GHI789jkl

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/property-maintenance
# OR for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/property-maintenance

# Airtable Configuration
AIRTABLE_API_KEY=keyABC123def456GHI789
AIRTABLE_BASE_ID=appXYZ123abc456
AIRTABLE_TABLE_NAME=Tickets

# Application Configuration
PORT=3000
NODE_ENV=production
```

### Step 3: Set Up Airtable

1. Create a new Airtable base
2. Create a table named "Tickets" with the following fields:

| Field Name   | Field Type      | Notes                          |
|-------------|-----------------|--------------------------------|
| Property ID | Single line text| Primary identifier             |
| Raised By   | Single line text| Tenant name                    |
| Title       | Single line text| Issue title                    |
| Description | Long text       | Detailed description           |
| Category    | Single select   | Plumbing, Electrical, etc.     |
| Priority    | Single select   | high, medium, low              |
| Status      | Single select   | open, in-progress, completed   |
| Image URL   | URL             | Link to issue photo            |
| MongoDB ID  | Single line text| Reference to MongoDB document  |
| Created At  | Date            | Ticket creation timestamp      |
| Updated At  | Date            | Last update timestamp          |

3. Get your API Key from [Airtable Account Settings](https://airtable.com/account)
4. Get your Base ID from the API documentation page

### Step 4: Create Telegram Bot

1. Open Telegram and search for [@BotFather](https://t.me/botfather)
2. Send `/newbot` and follow the instructions
3. Copy the bot token provided
4. Optional: Set bot commands for better UX:

```
/start - Start the bot
/newticket - Report a new maintenance issue
/mytickets - View your tickets
/help - Get help
/cancel - Cancel current operation
```

## Usage

### Start the Bot

```bash
# Development mode (with auto-restart)
npm run dev

# Production mode
npm start
```

You should see:

```
🚀 Starting Property Maintenance Bot...

📊 Connecting to MongoDB...
MongoDB Connected: cluster.mongodb.net

🤖 Initializing Telegram Bot...
Telegram bot is running...

✅ Application started successfully!
🎯 Bot is ready to receive messages.
```

### For Tenants (Using the Bot)

1. **Start a conversation**: Find your bot on Telegram and send `/start`

2. **Report an issue**:
   - Send `/newticket` or directly send a photo
   - The AI will analyze the image automatically

3. **Provide details**:
   - Enter your name when prompted
   - Enter your Property ID

4. **Review the ticket**: The bot will show AI-generated details:
   - Title (e.g., "Water leak under kitchen sink")
   - Description (detailed analysis)
   - Category (e.g., Plumbing)
   - Priority (high/medium/low)

5. **Edit if needed**: Use the inline buttons to edit any field:
   - ✏️ Edit Title
   - ✏️ Edit Description
   - ✏️ Edit Category
   - ✏️ Edit Priority
   - ✏️ Edit Property ID
   - ✏️ Edit Name

6. **Submit**: Click "✅ Submit Ticket" when satisfied

7. **Track tickets**: Use `/mytickets` to view all your submissions

### For Maintenance Teams (Airtable Dashboard)

1. Open your Airtable base
2. View all tickets in real-time as they're submitted
3. Filter by Status, Priority, Category, or Property ID
4. Update Status as work progresses (open → in-progress → completed)
5. Use Airtable views, automations, and integrations as needed

## Bot Commands

| Command      | Description                              |
|-------------|------------------------------------------|
| `/start`    | Initialize the bot and get welcome message|
| `/newticket`| Start reporting a new maintenance issue  |
| `/mytickets`| View your recent tickets (last 10)       |
| `/help`     | Show help information                    |
| `/cancel`   | Cancel current operation                 |

## Ticket Categories

The AI automatically categorizes issues into:

- 🔧 **Plumbing** - Leaks, clogs, water heaters
- ⚡ **Electrical** - Wiring, outlets, lighting
- ❄️ **HVAC** - Heating, cooling, ventilation
- 🏗️ **Structural** - Walls, floors, ceilings, doors
- 🔌 **Appliance** - Broken appliances
- 🐛 **Pest Control** - Infestations
- 🧹 **Cleaning** - Cleaning requests
- 🔒 **Security** - Locks, security systems
- 📦 **Other** - Miscellaneous issues

## Priority Levels

The AI assigns priority based on safety and urgency:

- 🔴 **High**: Safety hazards, water leaks, electrical issues, structural damage
- 🟡 **Medium**: Broken appliances, minor leaks, HVAC issues
- 🟢 **Low**: Cosmetic issues, minor wear and tear

## Project Structure

```
utkarshpathak/
├── src/
│   ├── config/
│   │   └── database.js          # MongoDB connection
│   ├── models/
│   │   ├── Ticket.js            # Ticket schema
│   │   └── UserSession.js       # Session management schema
│   ├── services/
│   │   ├── telegramBot.js       # Main bot logic
│   │   ├── geminiService.js     # AI image analysis
│   │   └── airtableService.js   # Airtable sync
│   └── index.js                 # Application entry point
├── uploads/                      # Temporary image storage
├── .env                          # Environment variables (not in git)
├── .env.example                  # Environment template
├── .gitignore
├── package.json
└── README.md
```

## Data Models

### Ticket Schema (MongoDB)

```javascript
{
  propertyID: String,           // Property identifier
  raisedBy: String,             // Tenant name
  tenantChatId: String,         // Telegram chat ID
  title: String,                // Issue title
  description: String,          // Detailed description
  category: String,             // One of 9 categories
  priority: String,             // high/medium/low
  status: String,               // open/in-progress/completed
  imageUrl: String,             // Photo URL
  airtableRecordId: String,     // Airtable sync reference
  createdAt: Date,              // Auto-generated
  updatedAt: Date               // Auto-generated
}
```

### User Session Schema (MongoDB)

```javascript
{
  chatId: String,               // Unique Telegram chat ID
  state: String,                // Conversation state
  tenantName: String,           // Cached tenant name
  propertyID: String,           // Cached property ID
  currentTicket: Object,        // In-progress ticket data
  editingField: String,         // Currently editing field
  lastActivity: Date            // Last interaction time
}
```

## API Keys and Security

### Getting API Keys

1. **Telegram Bot Token**:
   - Message [@BotFather](https://t.me/botfather) on Telegram
   - Create a new bot with `/newbot`
   - Save the token securely

2. **Gemini API Key**:
   - Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Sign in with Google account
   - Create an API key
   - Free tier available

3. **Airtable API Key**:
   - Go to [Airtable Account](https://airtable.com/account)
   - Generate a personal access token or use legacy API key
   - Note your Base ID from the API docs

4. **MongoDB URI**:
   - Local: `mongodb://localhost:27017/property-maintenance`
   - Atlas: Create cluster at [MongoDB Cloud](https://cloud.mongodb.com)

### Security Best Practices

- ✅ Never commit `.env` file to git
- ✅ Use environment variables for all secrets
- ✅ Restrict Airtable API key permissions
- ✅ Use MongoDB Atlas IP whitelist for production
- ✅ Regularly rotate API keys
- ✅ Use HTTPS for webhook mode (if implemented)

## Troubleshooting

### Bot doesn't respond

1. Check if the bot is running: Look for "Telegram bot is running..." message
2. Verify `TELEGRAM_BOT_TOKEN` in `.env`
3. Check MongoDB connection
4. Look for errors in console logs

### AI analysis fails

1. Verify `GEMINI_API_KEY` is correct
2. Check API quota limits
3. Ensure image file is valid JPEG/PNG
4. Check console for Gemini API errors

### Airtable sync fails

1. Verify `AIRTABLE_API_KEY` and `AIRTABLE_BASE_ID`
2. Check table name matches `AIRTABLE_TABLE_NAME`
3. Ensure all required fields exist in Airtable
4. Verify field types match (especially single select options)

### MongoDB connection issues

1. Check if MongoDB is running: `mongod --version`
2. Verify `MONGODB_URI` format
3. For Atlas: Check IP whitelist and credentials
4. Test connection: `mongosh <your-connection-string>`

## Development

### Running in Development Mode

```bash
npm run dev
```

This uses `nodemon` to auto-restart on file changes.

### Testing Locally

1. Use a test Telegram bot (create separate bot with BotFather)
2. Use local MongoDB or test database
3. Create test Airtable base
4. Set `NODE_ENV=development` in `.env`

## Future Enhancements

Potential features for future versions:

- 📧 Email notifications to maintenance team
- 📱 Mobile app for maintenance team
- 📈 Analytics dashboard for ticket trends
- 🌐 Multi-language support
- 🔔 Status update notifications to tenants
- 🗂️ File attachments (PDFs, videos)
- 👥 Multi-property management
- 🔐 Admin panel for configuration
- 📊 Reporting and analytics
- 🤝 Integration with other property management systems

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

ISC

## Support

For issues, questions, or suggestions:
- Create an issue in the repository
- Contact the development team

---

Built with ❤️ using Node.js, Telegram Bot API, Gemini AI, MongoDB, and Airtable
