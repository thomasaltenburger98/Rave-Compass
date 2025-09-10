import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as path from 'path';
import * as fs from 'fs/promises';

@Injectable()
export class UploadService {
  private readonly uploadPath: string;

  constructor(private config: ConfigService) {
    this.uploadPath = this.config.get('UPLOAD_PATH', './uploads');
  }

  async uploadFile(
    file: Express.Multer.File,
    userId: string,
  ): Promise<{ url: string; filename: string }> {
    // Ensure upload directory exists
    await this.ensureUploadDirectory();

    // Generate unique filename
    const fileExtension = path.extname(file.originalname);
    const filename = `${Date.now()}-${userId}${fileExtension}`;
    const filePath = path.join(this.uploadPath, 'chat', filename);

    // Ensure chat subdirectory exists
    await fs.mkdir(path.dirname(filePath), { recursive: true });

    // Save file
    await fs.writeFile(filePath, file.buffer);

    // Return public URL (adjust based on your static file serving setup)
    const publicUrl = `/uploads/chat/${filename}`;

    return {
      url: publicUrl,
      filename,
    };
  }

  async deleteFile(filename: string): Promise<void> {
    const filePath = path.join(this.uploadPath, 'chat', filename);
    try {
      await fs.unlink(filePath);
    } catch (error) {
      // File might not exist, which is fine
      console.warn(`Failed to delete file ${filePath}:`, error.message);
    }
  }

  private async ensureUploadDirectory(): Promise<void> {
    await fs.mkdir(this.uploadPath, { recursive: true });
  }

  validateFile(file: Express.Multer.File): { isValid: boolean; error?: string } {
    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'audio/mpeg',
      'audio/mp4',
      'audio/wav',
      'audio/webm',
      'application/pdf',
      'text/plain',
    ];

    if (file.size > maxSize) {
      return { isValid: false, error: 'File size too large (max 10MB)' };
    }

    if (!allowedTypes.includes(file.mimetype)) {
      return { isValid: false, error: 'File type not allowed' };
    }

    return { isValid: true };
  }
}