import Airtable from 'airtable';

class AirtableService {
  constructor() {
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(
      process.env.AIRTABLE_BASE_ID
    );
    this.tableName = process.env.AIRTABLE_TABLE_NAME || 'Tickets';
  }

  /**
   * Create a new ticket record in Airtable
   * @param {Object} ticketData - Ticket data from MongoDB
   * @returns {Promise<string>} Airtable record ID
   */
  async createTicket(ticketData) {
    try {
      const records = await this.base(this.tableName).create([
        {
          fields: {
            'Property ID': ticketData.propertyID,
            'Raised By': ticketData.raisedBy,
            'Title': ticketData.title,
            'Description': ticketData.description,
            'Category': ticketData.category,
            'Priority': ticketData.priority,
            'Status': ticketData.status,
            'Image URL': ticketData.imageUrl,
            'MongoDB ID': ticketData._id.toString(),
            'Created At': ticketData.createdAt.toISOString(),
            'Updated At': ticketData.updatedAt.toISOString()
          }
        }
      ]);

      console.log(`Ticket created in Airtable: ${records[0].id}`);
      return records[0].id;
    } catch (error) {
      console.error('Error creating ticket in Airtable:', error);
      throw error;
    }
  }

  /**
   * Update an existing ticket record in Airtable
   * @param {string} recordId - Airtable record ID
   * @param {Object} updates - Fields to update
   * @returns {Promise<Object>} Updated record
   */
  async updateTicket(recordId, updates) {
    try {
      const fields = {};

      if (updates.title) fields['Title'] = updates.title;
      if (updates.description) fields['Description'] = updates.description;
      if (updates.category) fields['Category'] = updates.category;
      if (updates.priority) fields['Priority'] = updates.priority;
      if (updates.status) fields['Status'] = updates.status;
      if (updates.propertyID) fields['Property ID'] = updates.propertyID;
      if (updates.updatedAt) fields['Updated At'] = updates.updatedAt.toISOString();

      const records = await this.base(this.tableName).update([
        {
          id: recordId,
          fields
        }
      ]);

      console.log(`Ticket updated in Airtable: ${recordId}`);
      return records[0];
    } catch (error) {
      console.error('Error updating ticket in Airtable:', error);
      throw error;
    }
  }

  /**
   * Delete a ticket record from Airtable
   * @param {string} recordId - Airtable record ID
   * @returns {Promise<void>}
   */
  async deleteTicket(recordId) {
    try {
      await this.base(this.tableName).destroy([recordId]);
      console.log(`Ticket deleted from Airtable: ${recordId}`);
    } catch (error) {
      console.error('Error deleting ticket from Airtable:', error);
      throw error;
    }
  }

  /**
   * Get all tickets from Airtable (for sync operations)
   * @returns {Promise<Array>} Array of ticket records
   */
  async getAllTickets() {
    try {
      const records = [];
      await this.base(this.tableName)
        .select({
          view: 'Grid view'
        })
        .eachPage((pageRecords, fetchNextPage) => {
          records.push(...pageRecords);
          fetchNextPage();
        });

      return records;
    } catch (error) {
      console.error('Error fetching tickets from Airtable:', error);
      throw error;
    }
  }
}

export default new AirtableService();
