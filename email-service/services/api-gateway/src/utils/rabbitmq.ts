import * as amqp from 'amqplib';
import type { ConsumeMessage } from 'amqplib';
import { config } from '../config';
import { logger } from './logger';

class RabbitMQConnectionWrapper {
  private connection: any = null;
  private channel: amqp.Channel | null = null;

  async connect(): Promise<void> {
    try {
      this.connection = await amqp.connect(config.rabbitmq.url);
      this.channel = await this.connection!.createChannel();

      // Assert queues
      await this.channel!.assertQueue(config.rabbitmq.queues.email, { durable: true });
      await this.channel!.assertQueue(config.rabbitmq.queues.whatsapp, { durable: true });
      await this.channel!.assertQueue(config.rabbitmq.queues.telegram, { durable: true });
      await this.channel!.assertQueue(config.rabbitmq.queues.summarization, { durable: true });
      await this.channel!.assertQueue(config.rabbitmq.queues.emailSync, { durable: true });

      logger.info('RabbitMQ connected and queues asserted');

      this.connection!.on('error', (err) => {
        logger.error('RabbitMQ connection error:', err);
      });

      this.connection!.on('close', () => {
        logger.warn('RabbitMQ connection closed');
      });
    } catch (error) {
      logger.error('Failed to connect to RabbitMQ:', error);
      throw error;
    }
  }

  async close(): Promise<void> {
    try {
      if (this.channel) {
        await this.channel.close();
      }
      if (this.connection) {
        await this.connection.close();
      }
      logger.info('RabbitMQ connection closed');
    } catch (error) {
      logger.error('Error closing RabbitMQ connection:', error);
    }
  }

  async publishToQueue(queue: string, message: any): Promise<boolean> {
    if (!this.channel) {
      throw new Error('RabbitMQ channel not initialized');
    }

    try {
      const sent = this.channel.sendToQueue(
        queue,
        Buffer.from(JSON.stringify(message)),
        { persistent: true }
      );
      
      if (sent) {
        logger.debug(`Message published to queue: ${queue}`);
      }
      
      return sent;
    } catch (error) {
      logger.error(`Error publishing to queue ${queue}:`, error);
      throw error;
    }
  }

  async consume(
    queue: string,
    callback: (message: any) => Promise<void>
  ): Promise<void> {
    if (!this.channel) {
      throw new Error('RabbitMQ channel not initialized');
    }

    await this.channel.consume(
      queue,
      async (msg: ConsumeMessage | null) => {
        if (msg) {
          try {
            const content = JSON.parse(msg.content.toString());
            await callback(content);
            this.channel!.ack(msg);
          } catch (error) {
            logger.error(`Error processing message from queue ${queue}:`, error);
            this.channel!.nack(msg, false, false);
          }
        }
      },
      { noAck: false }
    );

    logger.info(`Started consuming from queue: ${queue}`);
  }

  getChannel(): amqp.Channel {
    if (!this.channel) {
      throw new Error('RabbitMQ channel not initialized');
    }
    return this.channel;
  }
}

export const RabbitMQConnection = new RabbitMQConnectionWrapper();
