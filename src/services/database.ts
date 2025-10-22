import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, UpdateCommand, DeleteCommand, QueryCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { User, Routine, Interaction } from '../types';

export class DatabaseService {
  private client: DynamoDBDocumentClient;
  private usersTable: string;
  private routinesTable: string;
  private interactionsTable: string;

  constructor() {
    const dynamoClient = new DynamoDBClient({
      region: process.env.AWS_REGION || 'us-east-1',
    });
    this.client = DynamoDBDocumentClient.from(dynamoClient);

    this.usersTable = process.env.USERS_TABLE || 'adhd-users';
    this.routinesTable = process.env.ROUTINES_TABLE || 'adhd-routines';
    this.interactionsTable = process.env.INTERACTIONS_TABLE || 'adhd-interactions';
  }

  // User operations
  async getUser(userId: string): Promise<User | null> {
    try {
      const command = new GetCommand({
        TableName: this.usersTable,
        Key: { userId },
      });

      const response = await this.client.send(command);
      return response.Item as User || null;
    } catch (error) {
      console.error('Error getting user:', error);
      throw error;
    }
  }

  async createUser(user: User): Promise<void> {
    try {
      const command = new PutCommand({
        TableName: this.usersTable,
        Item: user,
        ConditionExpression: 'attribute_not_exists(userId)',
      });

      await this.client.send(command);
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

  async updateUser(userId: string, updates: Partial<User>): Promise<void> {
    try {
      const updateExpression = Object.keys(updates)
        .map(key => `#${key} = :${key}`)
        .join(', ');

      const expressionAttributeNames = Object.keys(updates)
        .reduce((acc, key) => ({ ...acc, [`#${key}`]: key }), {});

      const expressionAttributeValues = Object.keys(updates)
        .reduce((acc, key) => ({ ...acc, [`:${key}`]: updates[key as keyof User] }), {});

      const command = new UpdateCommand({
        TableName: this.usersTable,
        Key: { userId },
        UpdateExpression: `SET ${updateExpression}, updatedAt = :updatedAt`,
        ExpressionAttributeNames: expressionAttributeNames,
        ExpressionAttributeValues: {
          ...expressionAttributeValues,
          ':updatedAt': Date.now(),
        },
      });

      await this.client.send(command);
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  }

  // Routine operations
  async getUserRoutines(userId: string): Promise<Routine[]> {
    try {
      const command = new QueryCommand({
        TableName: this.routinesTable,
        KeyConditionExpression: 'userId = :userId',
        ExpressionAttributeValues: {
          ':userId': userId,
        },
      });

      const response = await this.client.send(command);
      return (response.Items as Routine[]) || [];
    } catch (error) {
      console.error('Error getting user routines:', error);
      throw error;
    }
  }

  async getRoutine(userId: string, routineId: string): Promise<Routine | null> {
    try {
      const command = new GetCommand({
        TableName: this.routinesTable,
        Key: { userId, routineId },
      });

      const response = await this.client.send(command);
      return response.Item as Routine || null;
    } catch (error) {
      console.error('Error getting routine:', error);
      throw error;
    }
  }

  async createRoutine(routine: Routine): Promise<void> {
    try {
      const command = new PutCommand({
        TableName: this.routinesTable,
        Item: routine,
      });

      await this.client.send(command);
    } catch (error) {
      console.error('Error creating routine:', error);
      throw error;
    }
  }

  async updateRoutine(userId: string, routineId: string, updates: Partial<Routine>): Promise<void> {
    try {
      const updateExpression = Object.keys(updates)
        .map(key => `#${key} = :${key}`)
        .join(', ');

      const expressionAttributeNames = Object.keys(updates)
        .reduce((acc, key) => ({ ...acc, [`#${key}`]: key }), {});

      const expressionAttributeValues = Object.keys(updates)
        .reduce((acc, key) => ({ ...acc, [`:${key}`]: updates[key as keyof Routine] }), {});

      const command = new UpdateCommand({
        TableName: this.routinesTable,
        Key: { userId, routineId },
        UpdateExpression: `SET ${updateExpression}, updatedAt = :updatedAt`,
        ExpressionAttributeNames: expressionAttributeNames,
        ExpressionAttributeValues: {
          ...expressionAttributeValues,
          ':updatedAt': Date.now(),
        },
      });

      await this.client.send(command);
    } catch (error) {
      console.error('Error updating routine:', error);
      throw error;
    }
  }

  async deleteRoutine(userId: string, routineId: string): Promise<void> {
    try {
      const command = new DeleteCommand({
        TableName: this.routinesTable,
        Key: { userId, routineId },
      });

      await this.client.send(command);
    } catch (error) {
      console.error('Error deleting routine:', error);
      throw error;
    }
  }

  // Interaction operations
  async recordInteraction(interaction: Interaction): Promise<void> {
    try {
      const command = new PutCommand({
        TableName: this.interactionsTable,
        Item: interaction,
      });

      await this.client.send(command);
    } catch (error) {
      console.error('Error recording interaction:', error);
      throw error;
    }
  }

  async getUserInteractions(userId: string, limit: number = 50): Promise<Interaction[]> {
    try {
      const command = new QueryCommand({
        TableName: this.interactionsTable,
        KeyConditionExpression: 'userId = :userId',
        ExpressionAttributeValues: {
          ':userId': userId,
        },
        ScanIndexForward: false, // Most recent first
        Limit: limit,
      });

      const response = await this.client.send(command);
      return (response.Items as Interaction[]) || [];
    } catch (error) {
      console.error('Error getting user interactions:', error);
      throw error;
    }
  }

  async getActiveRoutinesForReminders(): Promise<Routine[]> {
    try {
      const command = new ScanCommand({
        TableName: this.routinesTable,
        FilterExpression: 'isActive = :isActive',
        ExpressionAttributeValues: {
          ':isActive': true,
        },
      });

      const response = await this.client.send(command);
      return (response.Items as Routine[]) || [];
    } catch (error) {
      console.error('Error getting active routines:', error);
      throw error;
    }
  }
}