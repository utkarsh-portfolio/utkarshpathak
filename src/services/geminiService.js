import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs';

class GeminiService {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  }

  /**
   * Analyze a property maintenance image and generate ticket details
   * @param {string} imagePath - Path to the image file
   * @returns {Promise<Object>} Ticket details
   */
  async analyzePropertyImage(imagePath) {
    try {
      // Read the image file
      const imageData = fs.readFileSync(imagePath);
      const base64Image = imageData.toString('base64');

      const prompt = `You are a property maintenance expert analyzing an image submitted by a tenant.

Analyze this image and provide a detailed assessment in the following JSON format:

{
  "title": "Brief, clear title of the issue (max 10 words)",
  "description": "Detailed description of what you see in the image, what the problem is, and potential severity (2-4 sentences)",
  "category": "One of: Plumbing, Electrical, HVAC, Structural, Appliance, Pest Control, Cleaning, Security, or Other",
  "priority": "One of: high, medium, or low (based on urgency and safety concerns)",
  "analysis": "Brief technical analysis of the issue"
}

Guidelines:
- HIGH priority: Safety hazards, water leaks, electrical issues, structural damage, pest infestations
- MEDIUM priority: Broken appliances, minor leaks, heating/cooling issues, damaged fixtures
- LOW priority: Cosmetic issues, minor wear and tear, cleaning requests

Respond ONLY with valid JSON, no additional text.`;

      const result = await this.model.generateContent([
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: base64Image
          }
        },
        { text: prompt }
      ]);

      const response = await result.response;
      const text = response.text();

      // Parse the JSON response
      const cleanedText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const ticketData = JSON.parse(cleanedText);

      return ticketData;
    } catch (error) {
      console.error('Error analyzing image with Gemini:', error);

      // Return a default ticket if AI analysis fails
      return {
        title: 'Property Maintenance Issue',
        description: 'Image submitted for maintenance review. Manual assessment required.',
        category: 'Other',
        priority: 'medium',
        analysis: 'Automated analysis unavailable'
      };
    }
  }

  /**
   * Improve or refine a ticket description based on user input
   * @param {string} userInput - User's input for modification
   * @param {string} currentValue - Current value of the field
   * @param {string} fieldName - Name of the field being modified
   * @returns {Promise<string>} Refined value
   */
  async refineTicketField(userInput, currentValue, fieldName) {
    try {
      const prompt = `The user wants to modify the "${fieldName}" field of a property maintenance ticket.

Current value: "${currentValue}"
User's input: "${userInput}"

Please provide an improved, professional version that incorporates the user's input while maintaining clarity and professionalism. Keep it concise and relevant to property maintenance.

Respond with ONLY the refined text, no additional formatting or explanation.`;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const refinedText = response.text().trim();

      return refinedText;
    } catch (error) {
      console.error('Error refining ticket field:', error);
      return userInput; // Return user input as fallback
    }
  }
}

export default new GeminiService();
