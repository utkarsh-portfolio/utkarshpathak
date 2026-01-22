import 'dotenv/config';
import { connectDatabase } from './config/database.js';
import TelegramBotService from './services/telegramBot.js';

// Validate required environment variables
const requiredEnvVars = [
  'TELEGRAM_BOT_TOKEN',
  'GEMINI_API_KEY',
  'MONGODB_URI',
  'AIRTABLE_API_KEY',
  'AIRTABLE_BASE_ID'
];

const missingEnvVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingEnvVars.length > 0) {
  console.error('❌ Missing required environment variables:');
  missingEnvVars.forEach(varName => console.error(`   - ${varName}`));
  console.error('\nPlease create a .env file based on .env.example');
  process.exit(1);
}

async function startApplication() {
  try {
    console.log('🚀 Starting Property Maintenance Bot...\n');

    // Connect to MongoDB
    console.log('📊 Connecting to MongoDB...');
    await connectDatabase();

    // Initialize Telegram Bot
    console.log('🤖 Initializing Telegram Bot...');
    new TelegramBotService();

    console.log('\n✅ Application started successfully!');
    console.log('🎯 Bot is ready to receive messages.\n');
  } catch (error) {
    console.error('❌ Failed to start application:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n\n⚠️  Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n\n⚠️  Shutting down gracefully...');
  process.exit(0);
});

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled Rejection:', error);
  process.exit(1);
});

// Start the application
startApplication();
