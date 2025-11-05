import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class SupabaseStorageService {
  private readonly BUCKET_NAME = 'field-photos';

  constructor(private readonly supabase: SupabaseService) {}

  /**
   * Generate a path for field photos with tenant isolation
   * Structure: {tenantId}/fields/{fieldId}-{timestamp}-{fileName}
   */
  async getUploadUrl(tenantId: string, fieldId: string, fileName: string): Promise<string> {
    // Clean filename to avoid issues
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
    const timestamp = Date.now();
    
    // Structure: tenantId/fields/fieldId-timestamp-filename.ext
    const path = `${tenantId}/fields/${fieldId}-${timestamp}-${cleanFileName}`;
    
    // Supabase doesn't provide presigned upload URLs like S3
    // Instead, you upload directly and get the URL
    // Return the path that will be used for upload
    return path;
  }

  /**
   * Upload a file to Supabase Storage
   */
  async uploadFile(
    path: string,
    file: Buffer,
    contentType: string = 'image/jpeg',
  ) {
    const { data, error } = await this.supabase.uploadFile(
      this.BUCKET_NAME,
      path,
      file,
      {
        contentType,
        upsert: true,
      },
    );

    if (error) {
      throw new Error(`Upload failed: ${error.message}`);
    }

    // Get public URL
    const urlData = await this.supabase.getPublicUrl(this.BUCKET_NAME, path);

    return {
      path: data.path,
      url: urlData.data.publicUrl,
    };
  }

  /**
   * Get a public URL for a file
   */
  async getPublicUrl(path: string): Promise<string> {
    const result = await this.supabase.getPublicUrl(this.BUCKET_NAME, path);
    return result.data.publicUrl;
  }

  /**
   * Get a signed URL (temporary access) for a file
   */
  async getSignedUrl(path: string, expiresIn: number = 3600): Promise<string> {
    const { data, error } = await this.supabase.getSignedUrl(
      this.BUCKET_NAME,
      path,
      expiresIn,
    );

    if (error) {
      throw new Error(`Failed to generate signed URL: ${error.message}`);
    }

    return data.signedUrl;
  }

  /**
   * Delete a file from storage
   */
  async deleteFile(path: string): Promise<void> {
    const { error } = await this.supabase.deleteFile(this.BUCKET_NAME, path);

    if (error) {
      throw new Error(`Delete failed: ${error.message}`);
    }
  }

  /**
   * List files in a directory
   */
  async listFiles(prefix: string): Promise<any[]> {
    const client = this.supabase.getClient();
    const { data, error } = await client.storage
      .from(this.BUCKET_NAME)
      .list(prefix);

    if (error) {
      throw new Error(`List failed: ${error.message}`);
    }

    return data || [];
  }
}
