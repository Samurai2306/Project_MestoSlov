import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { config } from '../config/app.config';
import { logger } from '../utils/logger';
import crypto from 'crypto';
import path from 'path';

export class S3Service {
  private s3Client: S3Client;
  private bucket: string;

  constructor() {
    this.s3Client = new S3Client({
      region: config.aws.region,
      credentials: {
        accessKeyId: config.aws.accessKeyId,
        secretAccessKey: config.aws.secretAccessKey,
      },
    });

    this.bucket = config.aws.s3Bucket;
  }

  /**
   * Загрузить файл в S3
   */
  async uploadFile(
    file: Express.Multer.File,
    folder: 'audio' | 'images'
  ): Promise<string> {
    const fileExtension = path.extname(file.originalname);
    const fileName = `${folder}/${crypto.randomUUID()}${fileExtension}`;

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: fileName,
      Body: file.buffer,
      ContentType: file.mimetype,
    });

    try {
      await this.s3Client.send(command);
      const fileUrl = `https://${this.bucket}.s3.${config.aws.region}.amazonaws.com/${fileName}`;
      logger.info(`File uploaded to S3: ${fileUrl}`);
      return fileUrl;
    } catch (error) {
      logger.error('S3 upload error:', error);
      throw new Error('Failed to upload file to S3');
    }
  }

  /**
   * Удалить файл из S3
   */
  async deleteFile(fileUrl: string): Promise<void> {
    // Извлекаем ключ из URL
    const key = fileUrl.split('.amazonaws.com/')[1];
    if (!key) {
      throw new Error('Invalid S3 URL');
    }

    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    try {
      await this.s3Client.send(command);
      logger.info(`File deleted from S3: ${key}`);
    } catch (error) {
      logger.error('S3 delete error:', error);
      throw new Error('Failed to delete file from S3');
    }
  }

  /**
   * Сгенерировать signed URL для защищенного доступа к файлу
   */
  async getSignedUrl(fileUrl: string, expiresIn: number = 3600): Promise<string> {
    // Извлекаем ключ из URL
    const key = fileUrl.split('.amazonaws.com/')[1];
    if (!key) {
      throw new Error('Invalid S3 URL');
    }

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
    });

    try {
      // Генерируем signed URL с TTL
      const signedUrl = await getSignedUrl(this.s3Client, command as any, {
        expiresIn, // в секундах
      });

      return signedUrl;
    } catch (error) {
      logger.error('S3 signed URL generation error:', error);
      throw new Error('Failed to generate signed URL');
    }
  }

  /**
   * Получить signed URLs для массива файлов
   */
  async getSignedUrls(fileUrls: string[], expiresIn: number = 3600): Promise<string[]> {
    return Promise.all(fileUrls.map((url) => this.getSignedUrl(url, expiresIn)));
  }
}

export const s3Service = new S3Service();

